<p align="center"><img src="assets/reva/official-logo.png" alt="Reva by Rakesh" width="132"></p>

# Reva by Rakesh • Copper Cinema

**Unofficial modification of Vega.** Based on Vega, developed by Vega Org and its contributors.
Original project: https://github.com/vega-org/vega-app

Maintained by Rakesh Sah. An independently branded, noncommercial Android media player for authorized local and remote media. Package: `com.rakesh.reva`. Use only sources you own or are authorized to access.

## Version 5.8.7 (2027-01-02)

Candidate source branch: [reva-upstream-587](https://github.com/Rakeshsah-dev/Reva/tree/reva-upstream-587).
This branch incorporates upstream Vega through [8733ebb6f1b34f07b02c749183cfb6a2629ed374](https://github.com/vega-org/vega-app/commit/8733ebb6f1b34f07b02c749183cfb6a2629ed374), with Reva-specific modifications rather than an official Vega distribution. Each produced APK exposes its exact source revision in About; its build artifact and GitHub Actions run identify the corresponding commit. This branch is not a public release announcement.

### Significant changes
- Maintains Reva Copper Cinema styling, provider wheel, tab customization, offline-only saved media playback, durable partial HTTP/HLS checkpoints and Reva's verified in-app APK update mechanism.
- Progressive provider server discovery, per-title playback speed, playback shortcuts, chapter information, smart resume, seek preview/undo, subtitles replay and Android audio processing.
- Download quality/audio choices, supported authorized HLS downloads, storage manager and deletion verification.
- Feed and release calendar, updated anime ID mappings, library/search/history improvements, provider cache-policy and callback updates.
- Android Auto audio playback integration; video is not offered on the car media surface. Apple CarPlay is iOS-specific upstream source and is not part of the Android APK.
- No upstream remote OTA, forced update policy or Firebase collection. Android uses normal user-confirmed installation of verified Reva release APKs.

## Build

Use Node 22, Java 17, Android SDK and NDK versions specified by the project and committed lockfile. Native FFmpeg dependencies are produced by the pinned `.github/actions/ffmpeg` action (which invokes `scripts/build-ffmpeg.sh` and validates ABI outputs). The candidate GitHub Actions workflow `.github/workflows/reva-upstream-587.yml` builds native dependencies, runs TypeScript and regression tests, prebuilds Android and assembles signed ARM64/universal APKs.

For a local Android build, install the pinned dependencies with `npm ci`, use `npm run build:sandbox`, prepare the native FFmpeg artifacts with the pinned build script, and run `npx expo prebuild --platform android --clean --no-install`. Build with the generated Gradle wrapper and your own release signing key. See `.env.example` for optional configuration; supply any optional service credentials yourself. Never share private signing keys. For updates to the installed official Reva package, use the existing Reva signing certificate and increasing versionCode; your own locally signed APK cannot update an existing differently signed installation.

Stable releases: https://github.com/Rakeshsah-dev/Reva/releases
Portfolio: https://rakeshsah-dev.github.io/reva/

## License and attribution

The corresponding covered source and modifications are available under the [Vega Noncommercial Share-Alike License 1.0](LICENSE). See [NOTICE](NOTICE), [TRADEMARK.md](TRADEMARK.md), and applicable third-party licenses. No commercial use, ads, monetization or endorsement by Vega Org is implied or authorized. Earlier separately licensed material retains its applicable licensing terms. Reva is maintained independently.
