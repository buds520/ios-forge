import { readFile } from "node:fs/promises";
import path from "node:path";

export async function listExecutableProducts(root: string): Promise<string[]> {
  const manifest = await readFile(path.join(root, "Package.swift"), "utf8");
  const productNames = new Set<string>();
  const productRegex = /\.executable\s*\(\s*name:\s*"([^"]+)"/g;
  for (const match of manifest.matchAll(productRegex)) {
    productNames.add(match[1]);
  }

  const targetRegex = /\.executableTarget\s*\(\s*name:\s*"([^"]+)"/g;
  for (const match of manifest.matchAll(targetRegex)) {
    productNames.add(match[1]);
  }

  return [...productNames].sort();
}
