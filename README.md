# iOS Forge

iOS Forge is a VS Code extension for Apple-platform development. It detects Xcode, CocoaPods, and Swift Package Manager projects, then exposes common build and maintenance workflows through commands, tasks, and a compact project view.

## Features

- Detects `.xcworkspace`, `.xcodeproj`, `Podfile`, and `Package.swift`.
- Lists Xcode schemes, iOS Simulator destinations, and connected iOS device destinations.
- Runs `xcodebuild build`, `test`, and `clean` from VS Code.
- Runs `swift build`, `swift test`, `swift run`, and `swift package clean` for standalone Swift packages.
- Boots, builds, installs, and launches an app on an iOS Simulator.
- Builds, installs, and launches on connected iOS devices through `devicectl`.
- Provides `Debug` as a Debug build launch flow. LLDB breakpoint attachment is not bundled yet.
- Runs `pod install`, `pod update`, and `swift package resolve`.
- Provides a dedicated iOS Forge activity bar view.

## Requirements

- macOS with Xcode command line tools.
- CocoaPods for Pod workflows.
- Swift toolchain for SPM workflows.

## Commands

- `iOS Forge: Refresh Project`
- `iOS Forge: Build`
- `iOS Forge: Test`
- `iOS Forge: Run`
- `iOS Forge: Debug`
- `iOS Forge: Clean`
- `iOS Forge: Select Scheme`
- `iOS Forge: Select Destination`
- `iOS Forge: Pod Install`
- `iOS Forge: Pod Update`
- `iOS Forge: Resolve Swift Packages`

For a standalone Swift package, `Build`, `Test`, `Clean`, and `Run` automatically become SwiftPM tasks. For Xcode app projects, `Run` builds, installs, and launches on the selected iOS Simulator or connected iOS device.

## Notes

iOS Forge intentionally delegates to Apple tooling rather than replacing it. If a command fails, inspect the generated VS Code terminal task output first.

## Development smoke tests

- `npm run test:extension` creates a temporary Swift package, opens it in a VS Code Extension Host, activates iOS Forge, and verifies project import.
- `npm run test:install` packages the VSIX, installs it into an isolated VS Code extensions directory, and verifies `buds520.ios-forge` is installed.
- `npm run test:cocoapods` creates a temporary XcodeGen iOS app, runs `pod install`, opens the generated workspace in a VS Code Extension Host, and verifies CocoaPods import.
