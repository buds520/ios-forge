import * as vscode from "vscode";
import path from "node:path";
import os from "node:os";
import { createXcodebuildArgs, commandLine, shellEscape, type XcodebuildAction } from "./xcodebuild";
import { detectProjectFromDisk, listDestinations, listSchemes } from "./tooling";
import type { Destination } from "./parsers";
import type { IosProject } from "./projectDetector";
import { ProjectTreeProvider } from "./projectTree";

interface ExtensionState {
  project?: IosProject;
  schemes: string[];
  destinations: Destination[];
  selectedScheme?: string;
  selectedDestination?: Destination;
}

const state: ExtensionState = {
  schemes: [],
  destinations: []
};

let treeProvider: ProjectTreeProvider;

export function activate(context: vscode.ExtensionContext): void {
  treeProvider = new ProjectTreeProvider();
  context.subscriptions.push(vscode.window.registerTreeDataProvider("iosForge.project", treeProvider));

  const register = (command: string, callback: (...args: unknown[]) => unknown) => {
    context.subscriptions.push(vscode.commands.registerCommand(command, callback));
  };

  register("iosForge.refresh", refresh);
  register("iosForge.build", () => runXcodebuild("build"));
  register("iosForge.test", () => runXcodebuild("test"));
  register("iosForge.clean", () => runXcodebuild("clean"));
  register("iosForge.run", runOnSimulator);
  register("iosForge.selectScheme", selectScheme);
  register("iosForge.selectDestination", selectDestination);
  register("iosForge.podInstall", () => runSimpleTask("Pod Install", "pod install"));
  register("iosForge.podUpdate", () => runSimpleTask("Pod Update", "pod update"));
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
  state.selectedScheme ??= state.schemes[0];
  state.destinations = state.selectedScheme
    ? await listDestinations(state.project, state.selectedScheme).catch(() => [])
    : [];
  state.selectedDestination ??= state.destinations[0];
  treeProvider.refresh({
    project: state.project,
    scheme: state.selectedScheme,
    destination: state.selectedDestination
  });
}

async function selectScheme(): Promise<void> {
  await ensureProject();
  if (state.schemes.length === 0) {
    vscode.window.showWarningMessage("No Xcode schemes were found.");
    return;
  }
  const selected = await vscode.window.showQuickPick(state.schemes, {
    title: "Select iOS Forge Scheme"
  });
  if (!selected) {
    return;
  }
  state.selectedScheme = selected;
  state.destinations = state.project ? await listDestinations(state.project, selected).catch(() => []) : [];
  state.selectedDestination = state.destinations[0];
  treeProvider.refresh({ project: state.project, scheme: selected, destination: state.selectedDestination });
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
    { title: "Select iOS Simulator Destination" }
  );
  if (!selected) {
    return;
  }
  state.selectedDestination = selected.destination;
  treeProvider.refresh({ project: state.project, scheme: state.selectedScheme, destination: state.selectedDestination });
}

async function runXcodebuild(action: XcodebuildAction): Promise<void> {
  const project = await ensureRunnableProject();
  const scheme = await ensureScheme();
  const config = vscode.workspace.getConfiguration("iosForge");
  const destination = action === "clean" ? undefined : await ensureDestination();
  const args = createXcodebuildArgs({
    action,
    projectFlag: project.projectFlag,
    projectPath: project.projectPath,
    scheme,
    destination: destination?.specifier,
    configuration: config.get<string>("defaultConfiguration", "Debug"),
    derivedDataPath: config.get<string>("derivedDataPath") || undefined
  });

  await executeTask(`iOS Forge: ${capitalize(action)}`, "xcodebuild", args, project.root);
}

async function runOnSimulator(): Promise<void> {
  const project = await ensureRunnableProject();
  const scheme = await ensureScheme();
  const destination = await ensureDestination();
  const config = vscode.workspace.getConfiguration("iosForge");
  const derivedDataPath = config.get<string>("derivedDataPath") || path.join(os.tmpdir(), "ios-forge-derived-data");
  const buildArgs = createXcodebuildArgs({
    action: "build",
    projectFlag: project.projectFlag,
    projectPath: project.projectPath,
    scheme,
    destination: destination.specifier,
    configuration: config.get<string>("defaultConfiguration", "Debug"),
    derivedDataPath
  });
  const deviceId = destination.specifier.split("id=")[1];
  const script = [
    "set -e",
    commandLine("xcodebuild", buildArgs),
    `APP_PATH=$(find ${shellEscape(derivedDataPath)} -path '*Build/Products/*-iphonesimulator/*.app' -maxdepth 6 -type d | head -n 1)`,
    "if [ -z \"$APP_PATH\" ]; then echo 'iOS Forge could not find a built .app bundle.'; exit 1; fi",
    `BUNDLE_ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP_PATH/Info.plist")`,
    `xcrun simctl boot ${shellEscape(deviceId)} || true`,
    `xcrun simctl install ${shellEscape(deviceId)} "$APP_PATH"`,
    `xcrun simctl launch ${shellEscape(deviceId)} "$BUNDLE_ID"`
  ].join(" && ");

  await executeShellTask("iOS Forge: Run", script, project.root);
}

async function runSimpleTask(name: string, command: string): Promise<void> {
  const root = workspaceRoot();
  if (!root) {
    vscode.window.showWarningMessage("Open an iOS project folder first.");
    return;
  }
  await executeShellTask(`iOS Forge: ${name}`, command, root);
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
    throw new Error("No simulator destination selected.");
  }
  return state.selectedDestination;
}

function workspaceRoot(): string | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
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
