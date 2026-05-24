import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listExecutableProducts } from "../src/spm";

describe("listExecutableProducts", () => {
  it("extracts executable product and target names from Package.swift", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "ios-forge-spm-"));
    await writeFile(
      path.join(root, "Package.swift"),
      `
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "ZileiFactory",
  products: [
    .executable(name: "ZileiFactoryApp", targets: ["ZileiFactory"])
  ],
  targets: [
    .executableTarget(name: "ZileiFactory")
  ]
)
`
    );

    await expect(listExecutableProducts(root)).resolves.toEqual(["ZileiFactory", "ZileiFactoryApp"]);
  });
});
