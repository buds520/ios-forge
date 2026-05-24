import type { ProjectFlag } from "./projectDetector";

export type XcodebuildAction = "build" | "test" | "clean";

export interface XcodebuildRequest {
  action: XcodebuildAction;
  projectFlag: ProjectFlag;
  projectPath: string;
  scheme: string;
  destination?: string;
  configuration?: string;
  derivedDataPath?: string;
}

export function createXcodebuildArgs(request: XcodebuildRequest): string[] {
  const args = [
    request.projectFlag,
    request.projectPath,
    "-scheme",
    request.scheme
  ];

  if (request.destination) {
    args.push("-destination", request.destination);
  }
  if (request.configuration) {
    args.push("-configuration", request.configuration);
  }
  if (request.derivedDataPath) {
    args.push("-derivedDataPath", request.derivedDataPath);
  }

  args.push(request.action);
  return args;
}

export function shellEscape(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

export function commandLine(command: string, args: string[]): string {
  return [command, ...args.map(shellEscape)].join(" ");
}
