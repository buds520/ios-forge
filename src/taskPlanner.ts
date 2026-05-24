import type { IosProject } from "./projectDetector";
import { shellEscape } from "./xcodebuild";

export type SpmAction = "build" | "test" | "clean" | "run";

export interface PlannedTask {
  name: string;
  command: string;
  cwd: string;
}

export function createSpmTask(project: IosProject, action: SpmAction, executableProduct?: string): PlannedTask {
  const commandByAction: Record<SpmAction, string> = {
    build: "swift build",
    test: "swift test",
    clean: "swift package clean",
    run: executableProduct ? `swift run ${shellEscape(executableProduct)}` : "swift run"
  };
  const nameByAction: Record<SpmAction, string> = {
    build: "iOS Forge: Swift Build",
    test: "iOS Forge: Swift Test",
    clean: "iOS Forge: Swift Package Clean",
    run: "iOS Forge: Swift Run"
  };

  return {
    name: nameByAction[action],
    command: commandByAction[action],
    cwd: project.root
  };
}

export function shouldAllowPodCommand(project: IosProject | undefined): boolean {
  return project?.hasCocoaPods === true;
}
