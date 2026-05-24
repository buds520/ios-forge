# iOS Forge

iOS Forge is a VS Code extension for Apple-platform development. It detects Xcode, CocoaPods, and Swift Package Manager projects, then exposes common build and maintenance workflows through commands, tasks, and a compact project view.

## Features

- Detects `.xcworkspace`, `.xcodeproj`, `Podfile`, and `Package.swift`.
- Lists Xcode schemes and simulator destinations.
- Runs `xcodebuild build`, `test`, and `clean` from VS Code.
- Boots, builds, installs, and launches an app on an iOS Simulator.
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
- `iOS Forge: Run on Simulator`
- `iOS Forge: Clean`
- `iOS Forge: Select Scheme`
- `iOS Forge: Select Destination`
- `iOS Forge: Pod Install`
- `iOS Forge: Pod Update`
- `iOS Forge: Resolve Swift Packages`

## Notes

iOS Forge intentionally delegates to Apple tooling rather than replacing it. If a command fails, inspect the generated VS Code terminal task output first.
