import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

interface PackageJson {
  icon?: string;
  galleryBanner?: { color?: string; theme?: string };
  contributes: {
    keybindings?: Array<{ command: string; key: string; mac?: string }>;
    menus?: Record<string, Array<{ command: string; group?: string; when?: string }>>;
  };
}

async function readPackageJson(): Promise<PackageJson> {
  return JSON.parse(await readFile(path.join(__dirname, "..", "package.json"), "utf8")) as PackageJson;
}

describe("VS Code contributions", () => {
  it("provides a Marketplace-safe PNG icon and gallery banner", async () => {
    const manifest = await readPackageJson();
    expect(manifest.icon).toBe("resources/icon.png");
    expect(manifest.galleryBanner).toEqual(expect.objectContaining({ color: "#111827", theme: "dark" }));
  });

  it("provides Xcode-style macOS shortcuts for build, run, and test", async () => {
    const manifest = await readPackageJson();
    expect(manifest.contributes.keybindings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ command: "iosForge.build", mac: "cmd+b" }),
        expect.objectContaining({ command: "iosForge.run", mac: "cmd+r" }),
        expect.objectContaining({ command: "iosForge.debug", key: "f5" }),
        expect.objectContaining({ command: "iosForge.test", mac: "cmd+u" })
      ])
    );
  });

  it("surfaces scheme, destination, and run controls in visible menus", async () => {
    const manifest = await readPackageJson();
    expect(manifest.contributes.menus["view/title"]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ command: "iosForge.selectScheme" }),
        expect.objectContaining({ command: "iosForge.selectDestination" }),
        expect.objectContaining({ command: "iosForge.build" }),
        expect.objectContaining({ command: "iosForge.run" }),
        expect.objectContaining({ command: "iosForge.debug" })
      ])
    );
  });
});
