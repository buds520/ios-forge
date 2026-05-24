import { describe, expect, it } from "vitest";
import { detectProject } from "../src/projectDetector";

describe("detectProject", () => {
  it("prefers an Xcode workspace when CocoaPods generated one exists", () => {
    const result = detectProject("/repo", [
      "App.xcodeproj",
      "App.xcworkspace",
      "Podfile",
      "Package.swift"
    ]);

    expect(result).toMatchObject({
      root: "/repo",
      kind: "mixed",
      projectPath: "/repo/App.xcworkspace",
      projectFlag: "-workspace",
      hasCocoaPods: true,
      hasSwiftPackage: true
    });
  });

  it("falls back to an Xcode project when there is no workspace", () => {
    const result = detectProject("/repo", ["Demo.xcodeproj"]);

    expect(result).toMatchObject({
      kind: "xcode",
      projectPath: "/repo/Demo.xcodeproj",
      projectFlag: "-project"
    });
  });

  it("detects a standalone Swift package", () => {
    const result = detectProject("/repo", ["Package.swift"]);

    expect(result).toMatchObject({
      kind: "spm",
      projectPath: undefined,
      hasSwiftPackage: true
    });
  });
});
