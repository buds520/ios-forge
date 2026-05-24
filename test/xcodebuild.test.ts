import { describe, expect, it } from "vitest";
import { createXcodebuildArgs } from "../src/xcodebuild";

describe("createXcodebuildArgs", () => {
  it("builds workspace commands with scheme, destination, and configuration", () => {
    const args = createXcodebuildArgs({
      action: "build",
      projectFlag: "-workspace",
      projectPath: "/repo/App.xcworkspace",
      scheme: "App",
      destination: "platform=iOS Simulator,name=iPhone 16",
      configuration: "Debug",
      derivedDataPath: "/tmp/dd"
    });

    expect(args).toEqual([
      "-workspace",
      "/repo/App.xcworkspace",
      "-scheme",
      "App",
      "-destination",
      "platform=iOS Simulator,name=iPhone 16",
      "-configuration",
      "Debug",
      "-derivedDataPath",
      "/tmp/dd",
      "build"
    ]);
  });

  it("omits optional values when they are not configured", () => {
    const args = createXcodebuildArgs({
      action: "clean",
      projectFlag: "-project",
      projectPath: "/repo/App.xcodeproj",
      scheme: "App"
    });

    expect(args).toEqual(["-project", "/repo/App.xcodeproj", "-scheme", "App", "clean"]);
  });
});
