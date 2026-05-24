import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { promisify } from "node:util";
import { detectProject, type IosProject } from "./projectDetector";
import { parseDestinations, parseSchemes, type Destination } from "./parsers";

const execFileAsync = promisify(execFile);

export async function detectProjectFromDisk(root: string, preferWorkspace: boolean): Promise<IosProject> {
  const entries = await readdir(root);
  return detectProject(root, entries, { preferWorkspace });
}

export async function listSchemes(project: IosProject): Promise<string[]> {
  if (!project.projectFlag || !project.projectPath) {
    return [];
  }
  const { stdout } = await execFileAsync("xcodebuild", ["-list", project.projectFlag, project.projectPath], {
    cwd: project.root,
    maxBuffer: 1024 * 1024 * 10
  });
  return parseSchemes(stdout);
}

export async function listDestinations(project: IosProject, scheme: string): Promise<Destination[]> {
  if (!project.projectFlag || !project.projectPath || !scheme) {
    return [];
  }
  const { stdout } = await execFileAsync(
    "xcodebuild",
    ["-showdestinations", project.projectFlag, project.projectPath, "-scheme", scheme],
    {
      cwd: project.root,
      maxBuffer: 1024 * 1024 * 10
    }
  );
  return parseDestinations(stdout);
}
