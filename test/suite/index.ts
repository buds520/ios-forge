import assert from "node:assert/strict";
import * as vscode from "vscode";
import { state } from "../../src/state";
import type { ProjectKind } from "../../src/projectDetector";

export async function run(): Promise<void> {
  const expectedKind = (process.env.IOS_FORGE_EXPECT_PROJECT_KIND ?? "spm") as ProjectKind;
  const extension = vscode.extensions.getExtension("buds520.ios-forge");
  assert.ok(extension, "extension should be installed in the extension host");
  await extension.activate();

  await vscode.commands.executeCommand("iosForge.refresh");
  assert.equal(state.project?.kind, expectedKind);

  if (expectedKind === "spm") {
    assert.equal(state.project?.hasSwiftPackage, true);
    await vscode.commands.executeCommand("iosForge.build");
  }

  if (expectedKind === "cocoapods") {
    assert.equal(state.project?.hasCocoaPods, true);
    assert.equal(state.project?.projectFlag, "-workspace");
    assert.match(state.project?.projectPath ?? "", /\.xcworkspace$/);
    assert.equal(state.selectedScheme, "ZiLeiPodsApp");
  }

  assert.equal(state.project?.kind, expectedKind);
}
