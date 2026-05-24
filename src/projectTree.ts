import * as vscode from "vscode";
import type { Destination } from "./parsers";
import type { IosProject } from "./projectDetector";

export interface ProjectState {
  project?: IosProject;
  scheme?: string;
  destination?: Destination;
}

export class ProjectTreeProvider implements vscode.TreeDataProvider<ProjectTreeItem> {
  private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<ProjectTreeItem | undefined | void>();
  readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

  private state: ProjectState = {};

  refresh(state: ProjectState): void {
    this.state = state;
    this.onDidChangeTreeDataEmitter.fire();
  }

  getTreeItem(element: ProjectTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: ProjectTreeItem): vscode.ProviderResult<ProjectTreeItem[]> {
    if (element) {
      return [];
    }

    const project = this.state.project;
    if (!project) {
      return [new ProjectTreeItem("No workspace open", "Open a folder with an iOS project", "warning")];
    }

    const rows = [
      new ProjectTreeItem("Project", project.projectPath ?? project.root, "root-folder"),
      new ProjectTreeItem("Type", project.kind, "symbol-enum"),
      new ProjectTreeItem("Scheme", this.state.scheme ?? "Not selected", "symbol-method", {
        command: "iosForge.selectScheme",
        title: "Select Scheme"
      }, "scheme"),
      new ProjectTreeItem("Destination", this.state.destination?.label ?? "Not selected", "device-mobile", {
        command: "iosForge.selectDestination",
        title: "Select Destination"
      }, "destination")
    ];

    if (project.hasCocoaPods) {
      rows.push(new ProjectTreeItem("CocoaPods", "Podfile detected", "package"));
    }
    if (project.hasSwiftPackage) {
      rows.push(new ProjectTreeItem("SPM", "Package.swift detected", "archive"));
    }

    return rows;
  }
}

export class ProjectTreeItem extends vscode.TreeItem {
  constructor(
    label: string,
    description: string,
    icon: string,
    command?: vscode.Command,
    contextValue?: string
  ) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.description = description;
    this.tooltip = `${label}: ${description}`;
    this.iconPath = new vscode.ThemeIcon(icon);
    this.command = command;
    this.contextValue = contextValue;
  }
}
