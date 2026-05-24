import { describe, expect, it } from "vitest";
import { chooseDefaultScheme, parseDestinations, parseSchemes, selectableSchemes } from "../src/parsers";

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

describe("chooseDefaultScheme", () => {
  it("prefers app schemes over CocoaPods support schemes", () => {
    expect(chooseDefaultScheme(["Pods-ZiLeiPodsApp", "ZiLeiPodsApp"])).toBe("ZiLeiPodsApp");
  });

  it("falls back to the first scheme when only support schemes exist", () => {
    expect(chooseDefaultScheme(["Pods-ZiLeiPodsApp"])).toBe("Pods-ZiLeiPodsApp");
  });
});

describe("selectableSchemes", () => {
  it("hides CocoaPods support schemes when app schemes exist", () => {
    expect(selectableSchemes(["Pods-ZiLeiPodsApp", "ZiLeiPodsApp"])).toEqual(["ZiLeiPodsApp"]);
  });

  it("keeps support schemes when they are the only schemes", () => {
    expect(selectableSchemes(["Pods-ZiLeiPodsApp"])).toEqual(["Pods-ZiLeiPodsApp"]);
  });
});

describe("parseDestinations", () => {
  it("extracts usable iOS simulator destination specifiers", () => {
    const destinations = parseDestinations(`
{ platform:iOS Simulator, id:dvtdevice-DVTiOSDeviceSimulatorPlaceholder-iphonesimulator:placeholder, name:Any iOS Simulator Device }
{ platform:iOS Simulator, id:AAAA, OS:18.2, name:iPhone 16 }
{ platform:macOS, arch:arm64, variant:Designed for [iPad,iPhone], id:BBBB }
`);

    expect(destinations).toEqual([
      {
        label: "iPhone 16 (iOS 18.2)",
        specifier: "platform=iOS Simulator,id=AAAA",
        platform: "simulator"
      }
    ]);
  });

  it("extracts physical iOS device destinations", () => {
    const destinations = parseDestinations(`
{ platform:iOS, arch:arm64, id:00008110-001234563C91801E, name:XJ iPhone }
`);

    expect(destinations).toEqual([
      {
        label: "XJ iPhone",
        specifier: "platform=iOS,id=00008110-001234563C91801E",
        platform: "device"
      }
    ]);
  });
});
