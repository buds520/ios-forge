import { execFile } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { downloadAndUnzipVSCode, resolveCliPathFromVSCodeExecutablePath } from "@vscode/test-electron";

const execFileAsync = promisify(execFile);

async function main(): Promise<void> {
  const root = path.resolve(__dirname, "..", "..");
  const vsixPath = process.argv[2] ?? path.join(root, "ios-forge-0.2.0.vsix");
  const executablePath = await downloadAndUnzipVSCode("stable");
  const cliPath = resolveCliPathFromVSCodeExecutablePath(executablePath);
  const userDataDir = await mkdtemp(path.join(tmpdir(), "ios-forge-vscode-user-"));
  const extensionsDir = await mkdtemp(path.join(tmpdir(), "ios-forge-vscode-exts-"));

  const commonArgs = ["--user-data-dir", userDataDir, "--extensions-dir", extensionsDir];
  await execFileAsync(cliPath, [...commonArgs, "--install-extension", vsixPath]);
  const { stdout } = await execFileAsync(cliPath, [...commonArgs, "--list-extensions"]);
  if (!stdout.split(/\r?\n/).includes("buds520.ios-forge")) {
    throw new Error("VSIX installed, but buds520.ios-forge was not listed.");
  }

  console.log("VSIX install smoke passed: buds520.ios-forge");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
