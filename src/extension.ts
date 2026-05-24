import * as vscode from "vscode";
import path from "node:path";
import os from "node:os";
import { createXcodebuildArgs, commandLine, shellEscape, type XcodebuildAction } from "./xcodebuild";
import { detectProjectFromDisk, listDestinations, listSchemes } from "./tooling";
import { chooseDefaultScheme, selectableSchemes, type Destination } from "./parsers";
import type { IosProject } from "./projectDetector";
import { ProjectTreeProvider } from "./projectTree";
import { createSpmTask, shouldAllowPodCommand } from "./taskPlanner";
import { listExecutableProducts } from "./spm";
import { state } from "./state";

let treeProvider: ProjectTreeProvider;
let schemeStatusBarItem: vscode.StatusBarItem;
let destinationStatusBarItem: vscode.StatusBarItem;

export function activate(context: vscode.ExtensionContext): void {
  treeProvider = new ProjectTreeProvider();
  context.subscriptions.push(vscode.window.registerTreeDataProvider("iosForge.project", treeProvider));
  schemeStatusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  schemeStatusBarItem.command = "iosForge.selectScheme";
  schemeStatusBarItem.tooltip = "iOS Forge: Select Scheme";
  destinationStatusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
  destinationStatusBarItem.command = "iosForge.selectDestination";
  destinationStatusBarItem.tooltip = "iOS Forge: Select Device";
  context.subscriptions.push(schemeStatusBarItem, destinationStatusBarItem);

  const register = (command: string, callback: (...args: unknown[]) => Promise<unknown> | unknown) => {
    context.subscriptions.push(vscode.commands.registerCommand(command, (...args: unknown[]) => handleCommand(callback, args)));
  };

  register("iosForge.refresh", refresh);
  register("iosForge.build", () => runXcodebuild("build"));
  register("iosForge.test", () => runXcodebuild("test"));
  register("iosForge.clean", () => runXcodebuild("clean"));
  register("iosForge.run", runApp);
  register("iosForge.debug", debugApp);
  register("iosForge.selectScheme", selectScheme);
  register("iosForge.selectDestination", selectDestination);
  register("iosForge.podInstall", () => runPodTask("Pod Install", "pod install"));
  register("iosForge.podUpdate", () => runPodTask("Pod Update", "pod update"));
  register("iosForge.spmResolve", () => runSimpleTask("Swift Package Resolve", "swift package resolve"));
  register("iosForge.openDerivedData", openDerivedData);

  void refresh();
}

export function deactivate(): void {
  // VS Code disposes command and view subscriptions for us.
}

async function refresh(): Promise<void> {
  const root = workspaceRoot();
  if (!root) {
    treeProvider.refresh({});
    return;
  }

  const config = vscode.workspace.getConfiguration("iosForge");
  state.project = await detectProjectFromDisk(root, config.get<boolean>("preferWorkspace", true));
  state.schemes = await listSchemes(state.project).catch(() => []);
  if (!state.selectedScheme || !state.schemes.includes(state.selectedScheme)) {
    state.selectedScheme = chooseDefaultScheme(state.schemes);
  }
  state.destinations = state.selectedScheme
    ? await listDestinations(state.project, state.selectedScheme).catch(() => [])
    : [];
  state.selectedDestination ??= state.destinations[0];
  treeProvider.refresh({
    project: state.project,
    scheme: state.selectedScheme,
    destination: state.selectedDestination
  });
  updateStatusBar();
}

async function selectScheme(): Promise<void> {
  await ensureProject();
  if (state.schemes.length === 0) {
    vscode.window.showWarningMessage("No Xcode schemes were found.");
    return;
  }
  const selected = await vscode.window.showQuickPick(selectableSchemes(state.schemes), {
    title: "Select iOS Forge Scheme"
  });
  if (!selected) {
    return;
  }
  state.selectedScheme = selected;
  state.destinations = state.project ? await listDestinations(state.project, selected).catch(() => []) : [];
  state.selectedDestination = state.destinations[0];
  treeProvider.refresh({ project: state.project, scheme: selected, destination: state.selectedDestination });
  updateStatusBar();
}

async function selectDestination(): Promise<void> {
  await ensureProject();
  if (!state.selectedScheme) {
    await selectScheme();
  }
  if (state.destinations.length === 0 && state.project && state.selectedScheme) {
    state.destinations = await listDestinations(state.project, state.selectedScheme).catch(() => []);
  }
  const selected = await vscode.window.showQuickPick(
    state.destinations.map((destination) => ({
      label: destination.label,
      description: destination.specifier,
      destination
    })),
    { title: "Select iOS Device or Simulator" }
  );
  if (!selected) {
    return;
  }
  state.selectedDestination = selected.destination;
  treeProvider.refresh({ project: state.project, scheme: state.selectedScheme, destination: state.selectedDestination });
  updateStatusBar();
}

async function runXcodebuild(action: XcodebuildAction): Promise<void> {
  const project = await ensureProject();
  if (project?.kind === "spm" && project.hasSwiftPackage) {
    const planned = createSpmTask(project, action);
    await executeShellTask(planned.name, planned.command, planned.cwd);
    return;
  }
  const runnableProject = await ensureRunnableProject();
  const scheme = await ensureScheme();
  const config = vscode.workspace.getConfiguration("iosForge");
  const destination = action === "clean" ? undefined : await ensureDestination();
  const args = createXcodebuildArgs({
    action,
    projectFlag: runnableProject.projectFlag,
    projectPath: runnableProject.projectPath,
    scheme,
    destination: destination?.specifier,
    configuration: config.get<string>("defaultConfiguration", "Debug"),
    derivedDataPath: config.get<string>("derivedDataPath") || undefined
  });

  await executeTask(`iOS Forge: ${capitalize(action)}`, "xcodebuild", args, runnableProject.root);
}

async function runApp(): Promise<void> {
  await launchApp("Run");
}

async function debugApp(): Promise<void> {
  await launchApp("Debug");
  vscode.window.showInformationMessage(
    "iOS Forge launched a Debug build. Breakpoint debugging requires an iOS LLDB debug adapter, which is not bundled yet."
  );
}

async function launchApp(mode: "Run" | "Debug"): Promise<void> {
  const project = await ensureProject();
  if (project?.kind === "spm" && project.hasSwiftPackage) {
    const executableProduct = await pickExecutableProduct(project.root);
    const planned = createSpmTask(project, "run", executableProduct);
    await executeShellTask(planned.name, planned.command, planned.cwd);
    return;
  }
  const runnableProject = await ensureRunnableProject();
  const scheme = await ensureScheme();
  const destination = await ensureDestination();
  const config = vscode.workspace.getConfiguration("iosForge");
  const derivedDataPath = config.get<string>("derivedDataPath") || path.join(os.tmpdir(), "ios-forge-derived-data");
  const buildArgs = createXcodebuildArgs({
    action: "build",
    projectFlag: runnableProject.projectFlag,
    projectPath: runnableProject.projectPath,
    scheme,
    destination: destination.specifier,
    configuration: config.get<string>("defaultConfiguration", "Debug"),
    derivedDataPath
  });
  const deviceId = destinationId(destination);
  const script = [
    "set -e",
    commandLine("xcodebuild", buildArgs),
    `APP_PATH=$(find ${shellEscape(derivedDataPath)} \\( -path '*Build/Products/*-iphonesimulator/*.app' -o -path '*Build/Products/*-iphoneos/*.app' \\) -maxdepth 6 -type d | head -n 1)`,
    "if [ -z \"$APP_PATH\" ]; then echo 'iOS Forge could not find a built .app bundle.'; exit 1; fi",
    `BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP_PATH/Info.plist")`,
    ...installAndLaunchCommands(destination, deviceId)
  ].join(" && ");

  await executeShellTask(`iOS Forge: ${mode}`, script, runnableProject.root);
}

async function runPodTask(name: string, command: string): Promise<void> {
  const project = await ensureProject();
  if (!project || !shouldAllowPodCommand(project)) {
    vscode.window.showWarningMessage("No Podfile was found in the current workspace.");
    return;
  }
  await executeShellTask(`iOS Forge: ${name}`, command, project.root);
}

async function runSimpleTask(name: string, command: string): Promise<void> {
  const root = workspaceRoot();
  if (!root) {
    vscode.window.showWarningMessage("Open an iOS project folder first.");
    return;
  }
  await executeShellTask(`iOS Forge: ${name}`, command, root);
}

async function pickExecutableProduct(root: string): Promise<string | undefined> {
  const products = await listExecutableProducts(root).catch(() => []);
  if (products.length === 0) {
    return vscode.window.showInputBox({
      title: "Swift executable product",
      prompt: "Optional: enter an executable product name for swift run."
    });
  }
  if (products.length === 1) {
    return products[0];
  }
  return vscode.window.showQuickPick(products, { title: "Select Swift executable product" });
}

async function openDerivedData(): Promise<void> {
  const configured = vscode.workspace.getConfiguration("iosForge").get<string>("derivedDataPath");
  const derivedDataPath = configured || path.join(os.homedir(), "Library", "Developer", "Xcode", "DerivedData");
  await vscode.env.openExternal(vscode.Uri.file(derivedDataPath));
}

async function ensureProject(): Promise<IosProject | undefined> {
  if (!state.project) {
    await refresh();
  }
  return state.project;
}

async function ensureRunnableProject(): Promise<IosProject & { projectPath: string; projectFlag: "-workspace" | "-project" }> {
  const project = await ensureProject();
  if (!project?.projectFlag || !project.projectPath) {
    throw new Error("No Xcode workspace or project was found.");
  }
  return project as IosProject & { projectPath: string; projectFlag: "-workspace" | "-project" };
}

async function ensureScheme(): Promise<string> {
  if (!state.selectedScheme) {
    await selectScheme();
  }
  if (!state.selectedScheme) {
    throw new Error("No scheme selected.");
  }
  return state.selectedScheme;
}

async function ensureDestination(): Promise<Destination> {
  if (!state.selectedDestination) {
    await selectDestination();
  }
  if (!state.selectedDestination) {
    throw new Error("No iOS device or simulator selected.");
  }
  return state.selectedDestination;
}

function destinationId(destination: Destination): string {
  const id = /(?:^|,)id=([^,]+)/.exec(destination.specifier)?.[1];
  if (!id) {
    throw new Error(`Could not extract destination id from ${destination.specifier}.`);
  }
  return id;
}

function installAndLaunchCommands(destination: Destination, deviceId: string): string[] {
  if (destination.platform === "device") {
    return [
      `xcrun devicectl device install app --device ${shellEscape(deviceId)} "$APP_PATH"`,
      `xcrun devicectl device process launch --device ${shellEscape(deviceId)} "$BUNDLE_ID"`
    ];
  }

  return [
    `xcrun simctl boot ${shellEscape(deviceId)} || true`,
    "open -a Simulator",
    `xcrun simctl install ${shellEscape(deviceId)} "$APP_PATH"`,
    `xcrun simctl launch ${shellEscape(deviceId)} "$BUNDLE_ID"`
  ];
}

function workspaceRoot(): string | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
}

function updateStatusBar(): void {
  if (!state.project || state.project.kind === "empty") {
    schemeStatusBarItem.hide();
    destinationStatusBarItem.hide();
    return;
  }

  schemeStatusBarItem.text = `$(symbol-method) ${state.selectedScheme ?? "Select Scheme"}`;
  schemeStatusBarItem.show();

  if (state.project.projectFlag) {
    destinationStatusBarItem.text = `$(device-mobile) ${state.selectedDestination?.label ?? "Select Device"}`;
    destinationStatusBarItem.show();
  } else {
    destinationStatusBarItem.hide();
  }
}

async function handleCommand(callback: (...args: unknown[]) => Promise<unknown> | unknown, args: unknown[]): Promise<void> {
  try {
    await callback(...args);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    vscode.window.showErrorMessage(`iOS Forge: ${message}`);
  }
}

async function executeTask(name: string, command: string, args: string[], cwd: string): Promise<void> {
  const execution = new vscode.ShellExecution(commandLine(command, args), { cwd });
  const task = new vscode.Task(
    { type: "ios-forge", task: name },
    vscode.TaskScope.Workspace,
    name,
    "iOS Forge",
    execution,
    "$gcc"
  );
  await vscode.tasks.executeTask(task);
}

async function executeShellTask(name: string, script: string, cwd: string): Promise<void> {
  const task = new vscode.Task(
    { type: "ios-forge", task: name },
    vscode.TaskScope.Workspace,
    name,
    "iOS Forge",
    new vscode.ShellExecution(script, { cwd }),
    "$gcc"
  );
  await vscode.tasks.executeTask(task);
}

function capitalize(value: string): string {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;
}
