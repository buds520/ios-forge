# Publishing iOS Forge

## GitHub

The canonical repository is:

https://github.com/buds520/ios-forge

## Package locally

```sh
npm install
npm test
npm run lint
npm run compile
npm run package
```

The packaged extension is written to `ios-forge-0.1.0.vsix`.

## Publish to Visual Studio Marketplace

Publishing requires a Visual Studio Marketplace publisher and an Azure DevOps Personal Access Token that can manage that publisher.

```sh
npx vsce login buds520
npx vsce publish --packagePath ios-forge-0.1.0.vsix
```

If `vsce` reports `TF400813` or a PAT verification failure, the active token is not authorized for the publisher. Create or update the Marketplace publisher token here:

https://marketplace.visualstudio.com/manage/publishers/
