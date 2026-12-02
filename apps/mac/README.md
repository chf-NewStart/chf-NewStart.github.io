# Phloem for Mac

Phloem’s Mac Catalyst target packages the same local reader, native Swift bridges and CloudKit container as the iOS app. Its Mac bundle ID is `com.houfu72.phloem`. The Mac version and build number are set in `Phloem.xcodeproj`.

## Build

From the repository root, install the locked JavaScript dependencies, package the reader and prepare the workspace.

```sh
npm ci --prefix apps/ipad
node apps/mac/prepare-reader.mjs
(cd apps/mac && pod install --deployment)
open apps/mac/Phloem.xcworkspace
```

Choose the **Phloem** scheme and **My Mac (Mac Catalyst)**. The Mac workspace compiles Capacitor, Cordova and Browser from the npm packages. The iOS workspace continues to use its existing Swift packages.

After changing reader sources or the Mac version, run `node apps/mac/prepare-reader.mjs` again. It packages the reader’s allowlisted files and records the Mac version for Desk settings. The project’s Release configuration uses its Mac sandbox entitlements and the existing Phloem signing team.

For a test library, set the Xcode build setting `PHLOEM_BUNDLE_ID` to a separate identifier, such as `com.houfu72.phloem.macqa`. Use the production identifier and a matching Apple distribution profile for archive and App Store distribution. Local-only tests with an ad hoc build cannot verify private iCloud sync.

## Sample paper

Choose **Read sample paper** in the Mac library to open the bundled research article offline. The PDF uses the standard library import so a second opening preserves the reader’s notes. The authors, DOI and reuse license are recorded in [the paper credit](../../assets/phloem-sample/CREDIT.txt).
