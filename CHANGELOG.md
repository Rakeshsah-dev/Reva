# Changelog

All notable changes to Reva by Rakesh are recorded here. Release versions below refer to standalone Android builds.

## [5.8.2](https://github.com/Rakeshsah-dev/Reva/releases/tag/v5.8.2) — 2026-12-22

### Improved
- Keep the featured hero immersive and full-width with either landscape or portrait artwork. Horizontal swiping and dynamic Home colors are retained.
- Render artwork without a separate image-dimension request.
- Show cached catalogue data immediately when available; refresh stale content and publish completed rows progressively.
- Load up to three categories concurrently and avoid repeatedly normalizing unchanged rows.
- Distribute a smaller signed ARM64 APK (61.8 MB) alongside the universal APK (90.3 MB).

### Screenshots

Actual Reva 5.8.2 Android captures.

<table>
  <tr><th>Browse catalogue</th><th>Title details</th><th>Downloads</th><th>Settings</th></tr>
  <tr>
    <td><a href="assets/screenshots/5.8.2/catalogue.jpg"><img src="assets/screenshots/5.8.2/catalogue.jpg" width="180" alt="Latest, Movies and Web Series rows" /></a></td>
    <td><a href="assets/screenshots/5.8.2/details.jpg"><img src="assets/screenshots/5.8.2/details.jpg" width="180" alt="Copper Cinema title details and playback action bar" /></a></td>
    <td><a href="assets/screenshots/5.8.2/downloads.jpg"><img src="assets/screenshots/5.8.2/downloads.jpg" width="180" alt="Download progress and connection details" /></a></td>
    <td><a href="assets/screenshots/5.8.2/settings.jpg"><img src="assets/screenshots/5.8.2/settings.jpg" width="180" alt="Copper Cinema control room and provider manager" /></a></td>
  </tr>
</table>

### Verification
- 72 focused tests passed; both APK signatures, package identity, JavaScript bundle and FFmpeg ABIs verified.
- Provider response time and thumbnail availability vary. Comprehensive physical-device and Android TV runtime testing remains unverified.

## 5.8.1 — 2026-12-22

### Added
- Bulk provider installation: select all, deselect all, select individual entries, and install selected providers together.
- Show progress and installed, failed, skipped and remaining counts; retry failed installs and stop after the active installation.
- Skip already-installed providers; retain the active source and existing individual install actions.

## 5.8.0 — 2026-12-22

### Added and changed
- New Copper Cinema visual identity for Home, search, catalogue, library, title details, downloads, settings and player.
- Artwork-responsive Home with manually swipeable featured content.
- Vertical provider-selection dial with automatic selection after scrolling settles.
- Full-width five-tab bottom navigation, reworked video-player controls and Twin Reels buffering animation.
- Redesigned settings and Provider Manager, with inline retry for failures.

### Fixed
- Downloads → Watch opens the completed local file only, without automatic online or casting fallback.
- Missing or incomplete files show a clear error.

## [5.7.0](https://github.com/Rakeshsah-dev/Reva/releases/tag/v5.7.0) — 2026-12-15

- Standalone Reva Liquid Glass Android release, personal library, downloads, source management and casting.
- Signed universal APK and branded GitHub documentation.

Older releases remain available on GitHub. Required upstream and third-party credits are retained in LICENSE, NOTICE and the licenses directory.
