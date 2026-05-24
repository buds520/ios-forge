import path from "node:path";
import { execFile } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { promisify } from "node:util";
import { runTests } from "@vscode/test-electron";

const execFileAsync = promisify(execFile);

async function main(): Promise<void> {
  const extensionDevelopmentPath = path.resolve(__dirname, "..", "..");
  const extensionTestsPath = path.resolve(__dirname, "suite", "index");
  const workspacePath = process.env.IOS_FORGE_TEST_WORKSPACE ?? await createSwiftPackageFixture();

  await runTests({
    extensionDevelopmentPath,
    extensionTestsPath,
    launchArgs: [workspacePath, "--disable-workspace-trust"]
  });
}

async function createSwiftPackageFixture(): Promise<string> {
  const workspacePath = await mkdtemp(path.join(tmpdir(), "ios-forge-import-"));
  await execFileAsync("swift", ["package", "init", "--type", "executable", "--name", "ImportSmoke"], {
    cwd: workspacePath
  });
  return workspacePath;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
