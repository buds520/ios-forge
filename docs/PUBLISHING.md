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

The packaged extension is written to `ios-forge-<version>.vsix`.

## Publish to Visual Studio Marketplace

Publishing requires a Visual Studio Marketplace publisher and an Azure DevOps Personal Access Token that can manage that publisher.

```sh
npx vsce login buds520
npx vsce publish --packagePath ios-forge-<version>.vsix
```

If `vsce` reports `TF400813` or a PAT verification failure, the active token is not authorized for the publisher. Create or update the Marketplace publisher token here:

https://marketplace.visualstudio.com/manage/publishers/

## Automated tag publishing

The GitHub Actions workflow `.github/workflows/publish-marketplace.yml` publishes automatically when a `v*.*.*` tag is pushed.

Required repository setup:

1. Create or verify the `buds520` Marketplace publisher.
2. Create an Azure DevOps Personal Access Token with Marketplace `Manage` scope.
3. Add the token as a GitHub repository secret named `VSCE_PAT`.
4. Ensure `package.json` version matches the release tag. For example, package version `0.2.0` must be tagged as `v0.2.0`.

Release command:

```sh
git tag v0.2.0
git push origin v0.2.0
```

The workflow runs tests, lint, compile, audit, packages a VSIX, and then publishes with `vsce publish --packagePath ... --skip-duplicate`.
