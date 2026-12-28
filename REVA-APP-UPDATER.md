# Reva in-app updates
The standalone Android release offers **Settings → About → App updates**. A user can check manually or turn on/off a reminder after startup. A reminder runs no earlier than 15 seconds after launch, in the existing idle-work lane only on Home, and is throttled to one per 12 hours. One reminder per version is shown automatically; dismissing it is always allowed. No download starts without choosing Download.

Release discovery uses the official public GitHub Releases endpoint:
`https://api.github.com/repos/Rakeshsah-dev/Reva/releases/latest`.
Publish stable releases with tag `vX.Y.Z`, exact Android version name `X.Y.Z`, strictly increasing Android versionCode, and these exact APK asset names:
- `Reva-Copper-Cinema-X.Y.Z-arm64.apk`
- `Reva-Copper-Cinema-X.Y.Z-universal.apk` (includes armeabi-v7a + arm64-v8a)

GitHub must supply each asset's SHA-256 digest and size in its release metadata. The updater rejects missing/invalid metadata, non-stable tags, foreign repositories, unexpected URLs, non-newer versions and unavailable architectures. The ARM64 asset is preferred when the phone supports it; otherwise a compatible universal asset is selected.

Download is a direct native HTTPS request, with capped bytes, restricted GitHub storage redirects, cancellation, progress, and checksum verification. The APK stays inside Reva's private cache; a restricted, non-exported FileProvider shares only the update directory with the Android installer. Old update cache files are cleaned at next download. Android PackageManager checks the archive package and exact release version, strictly increasing native versionCode, and installed/archive signing certificate equality against Reva's existing pinned release signing certificate. Signer rotation requires an explicit future updater change. The installer is never launched automatically. After downloading, tap **Install** to validate again and invoke Android's standard installer UI. Android may first ask to allow installation from Reva; grant that permission only if you choose and return to Reva to tap Install again. No install is silent or forced. Play Store builds and iOS do not expose this feature. Expo/third-party OTA code is not used.

Checks: fixture tests match public v5.8.2 stable asset names and published digests, and reject manipulated metadata/unsupported ABI. Device-level QA before stable release: install signed 5.8.4 candidate, verify latest lower stable does not trigger, use an isolated signed newer test fixture/build to exercise download/progress/cancel/permissions, verify wrong signer/package/version/digest fails and test cancel/install; confirm data and configured providers survive update. Native compile/CI and physical Android installation are separate from these fixture checks.
