# 紫雷厂家产品试用反馈报告

日期：2026-05-25

## 测试对象

- 扩展：iOS Forge 0.2.0
- 测试产品：紫雷厂家（独立 Swift Package 可执行样例）
- 测试目录：`/tmp/zilei-factory-ios`

## 测试动作

1. 创建 Swift Package 可执行项目：`swift package init --type executable --name ZileiFactory`
2. 编译项目：`swift build`
3. 运行项目：`swift run ZileiFactory`
4. 检查本机可用 iOS 模拟器：`xcrun simctl list devices available`
5. 对照 iOS Forge 当前命令模型检查 SPM、Xcode、CocoaPods 工作流覆盖度。

## 结果

- Swift Package 样例可以正常编译并运行，输出 `Hello, world!`。
- `swift package clean` 可以正常完成。
- `swift test` 在该临时样例中返回 `no tests found`，原因是 `swift package init --type executable` 默认没有生成 Tests 目录；这属于样例覆盖不足，不是扩展命令规划错误。
- 本机有可用 iOS Simulator，至少一个 iPhone 16e 处于 Booted 状态。
- iOS Forge 当前可识别 `Package.swift`，但 `Build`、`Test`、`Clean`、`Run` 命令仍只面向 `.xcworkspace/.xcodeproj`。

## 主要反馈

1. 纯 SPM 项目体验不完整。用户打开只有 `Package.swift` 的项目时，期望 `Build` 直接执行 `swift build`，`Test` 执行 `swift test`，`Run` 执行 `swift run`，而不是提示缺少 Xcode 工程。
2. SPM 可执行产品需要可选择。`swift run` 在多 executable product 项目里需要目标名，扩展应能从 `Package.swift` 提取 executable targets 或提供输入框兜底。
3. 命令错误应该用 VS Code 消息提示。当前异步 command 抛错可能只进开发者控制台，对普通用户不够清楚。
4. CocoaPods 命令应该在未检测到 `Podfile` 时给出友好提示，避免在错误目录直接跑 `pod install`。

## 本轮优化决定

- 优先补齐纯 SPM 的 `Build`、`Test`、`Run`、`Clean`。
- 抽出命令规划模块并加单元测试，避免 VS Code API 绑定过深导致回归难测。
- 加命令错误提示包装，让用户看到可理解的失败原因。
- 将命令标题从 `Run on Simulator` 调整为 `Run`，避免纯 SPM 项目被模拟器措辞误导。
- 保持测试样例在 `/tmp`，不把紫雷厂家测试数据打进发布包。

## 优化后复测

- 新增 SPM 命令规划测试：`swift build`、`swift test`、`swift run <product>`、`swift package clean`。
- 紫雷厂家样例复测：`swift build` 通过，`swift run ZileiFactory` 输出 `Hello, world!`，`swift package clean` 通过。
- VSIX 打包确认：`docs/qa` 不进入扩展包。

## 新建项目、导入、安装复测

- 新建干净 Swift Package 项目：`/tmp/ios-forge-import-spm`，`swift run ImportSmoke` 输出 `Hello, world!`。
- 使用 VS Code Extension Host 打开临时 Swift Package，扩展可以激活并识别为 `spm` 项目。
- 使用隔离 VS Code 用户目录和扩展目录安装 `ios-forge-0.2.0.vsix`，`--list-extensions` 可以查到 `buds520.ios-forge`。
- 将导入测试和安装测试固化为 npm 脚本：`npm run test:extension`、`npm run test:install`。

## CocoaPods 项目模拟复测

- 使用 XcodeGen 生成临时 iOS App 工程：`/tmp/ios-forge-cocoapods-smoke`。
- 运行 `pod install` 生成 `ZiLeiPodsApp.xcworkspace`，CocoaPods 提示该 Podfile 没有依赖，但 workspace 集成成功。
- 运行 `xcodebuild -list -workspace ZiLeiPodsApp.xcworkspace`，可识别 `ZiLeiPodsApp` scheme。
- 运行 `xcodebuild -workspace ZiLeiPodsApp.xcworkspace -scheme ZiLeiPodsApp -destination 'generic/platform=iOS Simulator' -configuration Debug CODE_SIGNING_ALLOWED=NO build`，结果 `BUILD SUCCEEDED`。
- 使用 VS Code Extension Host 打开临时 CocoaPods workspace，扩展识别为 `cocoapods`，并优先选择 `.xcworkspace`。
- 发现并修复默认 scheme 选择问题：CocoaPods workspace 会列出 `Pods-*` support scheme，扩展现在优先选择非 `Pods-` 的 App scheme。
- 将 CocoaPods 导入测试固化为 npm 脚本：`npm run test:cocoapods`。

## 真实 VS Code.app GUI 复测

- 使用 `@vscode/test-electron` 下载的真实 VS Code.app：`.vscode-test/vscode-darwin-arm64-1.121.0/Visual Studio Code.app`。
- 使用独立用户目录和扩展目录安装本地 VSIX：`/tmp/ios-forge-gui-user`、`/tmp/ios-forge-gui-exts`。
- 安装命令返回 `Extension 'ios-forge-0.2.0.vsix' was successfully installed.`，`--list-extensions` 返回 `buds520.ios-forge`。
- 用真实 VS Code 窗口打开 CocoaPods iOS 项目：`/tmp/ios-forge-gui-cocoapods`。
- iOS Forge 活动栏视图显示：`Type cocoapods`、`Scheme ZiLeiGuiApp`、`CocoaPods Podfile detected`。
- 真实 GUI 第一次执行 Build 时发现 destination 被选为 `Any iOS Simulator Device` placeholder，导致 xcodebuild 卡住。
- 修复 destination 解析：过滤 `dvtdevice-*` 和 `Any *` placeholder destination。
- 重装 VSIX 后再次打开真实 VS Code，iOS Forge 视图显示真实 destination：`iPad (A16) (iOS 26.3.1)`。
- 从 VS Code 命令面板执行 `iOS Forge: Build`，终端运行真实 xcodebuild，最终输出 `** BUILD SUCCEEDED **`。

## Xcode 风格操作体验复测

- 在真实 VS Code.app 中安装最新 `ios-forge-0.2.0.vsix`，打开 `/tmp/ios-forge-gui-cocoapods`。
- iOS Forge 活动栏可见，视图顶部直接显示 `Run (⌘R)`、`Build (⌘B)`、`Select Scheme`、`Select Destination`、`Refresh Project`。
- 项目树直接显示 `Scheme ZiLeiGuiApp` 和 `Destination iPad (A16) (iOS 26.3.1)`。
- VS Code 状态栏左侧显示当前 scheme 和 device，点击 scheme 打开 `Select iOS Forge Scheme`，点击 device 打开 `Select iOS Simulator Destination`。
- 按 `⌘B` 不再只是折叠侧边栏，而是直接启动 `iOS Forge: Build - Task`，终端输出真实 `xcodebuild` 命令并完成 `** BUILD SUCCEEDED **`。
- 发现并修复 scheme 选择器噪音：CocoaPods support scheme `Pods-*` 不再优先展示；当存在 App scheme 时，选择器只展示 `ZiLeiGuiApp`，避免用户误选 Pods target。

## 最终验证命令

- `npm test`：6 个测试文件、18 个测试通过。
- `npm run lint`：通过。
- `npm run compile`：通过。
- `npm audit --omit=optional`：0 vulnerabilities。
- `npm run test:extension`：通过。
- `npm run test:cocoapods`：通过。
- `npm run test:install`：VSIX 安装 smoke 通过，识别 `buds520.ios-forge`。
