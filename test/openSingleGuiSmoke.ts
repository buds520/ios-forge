import { execFile } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { downloadAndUnzipVSCode, resolveCliPathFromVSCodeExecutablePath } from "@vscode/test-electron";

const execFileAsync = promisify(execFile);

async function main(): Promise<void> {
  const root = path.resolve(__dirname, "..", "..");
  const workspacePath = process.argv[2] ?? "/tmp/ios-forge-gui-cocoapods";
  const vsixPath = process.argv[3] ?? path.join(root, "ios-forge-0.2.0.vsix");
  const userDataDir = path.join(tmpdir(), "ios-forge-single-gui-user");
  const extensionsDir = path.join(tmpdir(), "ios-forge-single-gui-exts");

  const executablePath = await downloadAndUnzipVSCode("stable");
  const cliPath = resolveCliPathFromVSCodeExecutablePath(executablePath);
  await closeTestCodeProcesses(executablePath);
  await rm(userDataDir, { recursive: true, force: true });
  await rm(extensionsDir, { recursive: true, force: true });
  await mkdir(userDataDir, { recursive: true });
  await mkdir(extensionsDir, { recursive: true });

  const commonArgs = ["--user-data-dir", userDataDir, "--extensions-dir", extensionsDir];
  await execFileAsync(cliPath, [...commonArgs, "--install-extension", vsixPath, "--force"]);
  await execFileAsync(cliPath, [
    ...commonArgs,
    "--reuse-window",
    "--disable-workspace-trust",
    workspacePath
  ]);

  console.log(`Opened exactly one isolated VS Code GUI test window for ${workspacePath}`);
}

async function closeTestCodeProcesses(executablePath: string): Promise<void> {
  const appRoot = executablePath.split(".app/Contents/MacOS/Code")[0] + ".app";
  await execFileAsync("/usr/bin/pkill", ["-f", appRoot]).catch(() => undefined);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
