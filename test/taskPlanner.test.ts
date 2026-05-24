import { describe, expect, it } from "vitest";
import { createSpmTask, shouldAllowPodCommand } from "../src/taskPlanner";
import type { IosProject } from "../src/projectDetector";

const spmProject: IosProject = {
  root: "/tmp/zilei-factory-ios",
  kind: "spm",
  hasCocoaPods: false,
  hasSwiftPackage: true
};

describe("createSpmTask", () => {
  it("plans build, test, and clean for standalone Swift packages", () => {
    expect(createSpmTask(spmProject, "build")).toEqual({
      name: "iOS Forge: Swift Build",
      command: "swift build",
      cwd: "/tmp/zilei-factory-ios"
    });
    expect(createSpmTask(spmProject, "test")).toEqual({
      name: "iOS Forge: Swift Test",
      command: "swift test",
      cwd: "/tmp/zilei-factory-ios"
    });
    expect(createSpmTask(spmProject, "clean")).toEqual({
      name: "iOS Forge: Swift Package Clean",
      command: "swift package clean",
      cwd: "/tmp/zilei-factory-ios"
    });
  });

  it("plans swift run with the selected executable product", () => {
    expect(createSpmTask(spmProject, "run", "ZileiFactory")).toEqual({
      name: "iOS Forge: Swift Run",
      command: "swift run 'ZileiFactory'",
      cwd: "/tmp/zilei-factory-ios"
    });
  });
});

describe("shouldAllowPodCommand", () => {
  it("blocks CocoaPods commands outside Podfile projects", () => {
    expect(shouldAllowPodCommand(spmProject)).toBe(false);
  });

  it("allows CocoaPods commands when a Podfile was detected", () => {
    expect(shouldAllowPodCommand({ ...spmProject, kind: "cocoapods", hasCocoaPods: true })).toBe(true);
  });
});
