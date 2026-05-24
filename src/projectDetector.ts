import path from "node:path";

export type ProjectKind = "empty" | "xcode" | "cocoapods" | "spm" | "mixed";
export type ProjectFlag = "-workspace" | "-project";

export interface IosProject {
  root: string;
  kind: ProjectKind;
  projectPath?: string;
  projectFlag?: ProjectFlag;
  hasCocoaPods: boolean;
  hasSwiftPackage: boolean;
  workspaceName?: string;
  projectName?: string;
}

export function detectProject(
  root: string,
  entries: string[],
  options: { preferWorkspace?: boolean } = {}
): IosProject {
  const preferWorkspace = options.preferWorkspace ?? true;
  const workspaces = entries.filter((entry) => entry.endsWith(".xcworkspace")).sort();
  const projects = entries.filter((entry) => entry.endsWith(".xcodeproj")).sort();
  const hasCocoaPods = entries.includes("Podfile");
  const hasSwiftPackage = entries.includes("Package.swift");

  const selectedWorkspace = preferWorkspace ? workspaces[0] : undefined;
  const selectedProject = selectedWorkspace ? undefined : projects[0];
  const projectEntry = selectedWorkspace ?? selectedProject;
  const projectFlag = selectedWorkspace ? "-workspace" : selectedProject ? "-project" : undefined;

  let kind: ProjectKind = "empty";
  if (projectEntry && hasCocoaPods && hasSwiftPackage) {
    kind = "mixed";
  } else if (projectEntry && hasCocoaPods) {
    kind = "cocoapods";
  } else if (projectEntry) {
    kind = "xcode";
  } else if (hasSwiftPackage) {
    kind = "spm";
  }

  return {
    root,
    kind,
    projectPath: projectEntry ? path.join(root, projectEntry) : undefined,
    projectFlag,
    hasCocoaPods,
    hasSwiftPackage,
    workspaceName: selectedWorkspace,
    projectName: selectedProject
  };
}
