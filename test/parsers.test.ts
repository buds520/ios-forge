import { describe, expect, it } from "vitest";
import { parseDestinations, parseSchemes } from "../src/parsers";

describe("parseSchemes", () => {
  it("extracts scheme names from xcodebuild -list output", () => {
    const schemes = parseSchemes(`
Information about workspace "App":
    Schemes:
        App
        AppTests
`);

    expect(schemes).toEqual(["App", "AppTests"]);
  });
});

describe("parseDestinations", () => {
  it("extracts usable iOS simulator destination specifiers", () => {
    const destinations = parseDestinations(`
{ platform:iOS Simulator, id:AAAA, OS:18.2, name:iPhone 16 }
{ platform:macOS, arch:arm64, variant:Designed for [iPad,iPhone], id:BBBB }
`);

    expect(destinations).toEqual([
      {
        label: "iPhone 16 (iOS 18.2)",
        specifier: "platform=iOS Simulator,id=AAAA"
      }
    ]);
  });
});
