import { execFile } from "node:child_process";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { runTests } from "@vscode/test-electron";

const execFileAsync = promisify(execFile);

async function main(): Promise<void> {
  const root = path.resolve(__dirname, "..", "..");
  const workspacePath = await createCocoaPodsFixture();

  await execFileAsync("xcodegen", ["generate"], { cwd: workspacePath });
  await execFileAsync("pod", ["install"], { cwd: workspacePath, maxBuffer: 1024 * 1024 * 10 });
  await execFileAsync("xcodebuild", ["-list", "-workspace", "ZiLeiPodsApp.xcworkspace"], {
    cwd: workspacePath,
    maxBuffer: 1024 * 1024 * 10
  });
  await execFileAsync(
    "xcodebuild",
    [
      "-workspace",
      "ZiLeiPodsApp.xcworkspace",
      "-scheme",
      "ZiLeiPodsApp",
      "-destination",
      "generic/platform=iOS Simulator",
      "-configuration",
      "Debug",
      "CODE_SIGNING_ALLOWED=NO",
      "build"
    ],
    {
      cwd: workspacePath,
      maxBuffer: 1024 * 1024 * 20
    }
  );

  await runTests({
    extensionDevelopmentPath: root,
    extensionTestsPath: path.join(root, "dist", "test", "suite", "index"),
    launchArgs: [workspacePath, "--disable-workspace-trust"],
    extensionTestsEnv: {
      IOS_FORGE_EXPECT_PROJECT_KIND: "cocoapods"
    }
  });

  console.log(`CocoaPods smoke passed: ${workspacePath}`);
}

async function createCocoaPodsFixture(): Promise<string> {
  const workspacePath = await mkdtemp(path.join(tmpdir(), "ios-forge-cocoapods-"));
  const sourcePath = path.join(workspacePath, "ZiLeiPodsApp");
  await mkdir(sourcePath, { recursive: true });
  await writeFile(path.join(workspacePath, "project.yml"), projectYml());
  await writeFile(path.join(workspacePath, "Podfile"), podfile());
  await writeFile(path.join(sourcePath, "AppDelegate.swift"), appDelegate());
  await writeFile(path.join(sourcePath, "Info.plist"), infoPlist());
  return workspacePath;
}

function projectYml(): string {
  return `name: ZiLeiPodsApp
options:
  bundleIdPrefix: com.iosforge
  deploymentTarget:
    iOS: "17.0"
settings:
  base:
    SWIFT_VERSION: "6.0"
targets:
  ZiLeiPodsApp:
    type: application
    platform: iOS
    sources:
      - ZiLeiPodsApp
    info:
      path: ZiLeiPodsApp/Info.plist
      properties:
        CFBundleDisplayName: ZiLeiPodsApp
        CFBundleIdentifier: com.iosforge.ZiLeiPodsApp
        CFBundleVersion: "1"
        CFBundleShortVersionString: "1.0"
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.iosforge.ZiLeiPodsApp
        CODE_SIGNING_ALLOWED: NO
`;
}

function podfile(): string {
  return `platform :ios, '17.0'

target 'ZiLeiPodsApp' do
  use_frameworks!
end
`;
}

function appDelegate(): string {
  return `import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        let viewController = UIViewController()
        viewController.view.backgroundColor = .systemBackground
        window.rootViewController = viewController
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}
`;
}

function infoPlist(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
</dict>
</plist>
`;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
