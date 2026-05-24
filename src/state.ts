import type { Destination } from "./parsers";
import type { IosProject } from "./projectDetector";

export interface ExtensionState {
  project?: IosProject;
  schemes: string[];
  destinations: Destination[];
  selectedScheme?: string;
  selectedDestination?: Destination;
}

export const state: ExtensionState = {
  schemes: [],
  destinations: []
};
