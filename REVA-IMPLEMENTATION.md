# Reva by Rakesh — integrated Android source snapshot

This snapshot is based on the supplied Reva-Complete-Source.zip. It is a source candidate, not a verified APK. Android package: `com.rakesh.reva`; app version: 5.7.0. Preserve the existing permanent signing key and repository secrets. Do not regenerate them.

## Integrated work
- Shared theme-aware reflective surface layer; single clipped reflection rather than duplicate overlays. Light, neutral Dark, AMOLED and wallpaper-derived Monet presets; existing custom colors and backgrounds preserved.
- Branded Home header, responsive featured artwork card, matching catalogue skeletons and phone poster spacing. Search, Library, Downloads, Settings and content detail styling from the supplied source retained; additional search results, player controls, provider drawer and dialog treatments integrated.
- Native navigation backdrop blur remains based on Expo BlurView with its existing target. The Android API 33+ RuntimeShader wrapper displaces the rendered blur layer experimentally; it has a separate Appearance toggle and falls back to the existing blur when the view manager is unavailable. This is not a verified device-wide optical refraction system. Reflective surfaces elsewhere are not live backdrop blur.
- Removed the unused app update implementation from the diagnostics screen, and retained upstream startup update removal. Provider auto-update, followed-show notifications and diagnostics remain. Internal legacy compatibility identifiers and service endpoints are intentionally not globally renamed. Upstream LICENSE and NOTICE are preserved.
- Reva splash artwork references and proper 320x180 raster TV banner. Existing selectable launcher aliases are retained. The Reva splash uses a static logo and BootSplash handoff rather than the original animated vector ring.
- Added a separate `Reva source validation` workflow on pushes to `reva-design`. It installs dependencies, parses source, checks plugin syntax, runs TypeScript and Jest. It does not compile or sign an APK. The existing release workflow remains unchanged.

## Checks performed in this environment
- 735 TS/JS source files parsed with zero syntax errors (global TypeScript compiler; not full semantic type-checking).
- Three modified prebuild plugins passed Node syntax checking.
- Pure TypeScript smoke assertions passed for all theme backgrounds, glass material variants, optical fallback search entry, provider manager and absent application updater entries.
- All fifteen generated splash drawable references point to the Reva artwork.
- Original LICENSE and NOTICE bytes unchanged.

## Still required
- Dependency install and full TypeScript/Jest execution on Node 22. No project node_modules or Android SDK in the editing environment.
- Expo prebuild and Gradle/Kotlin compilation. Native shader behavior, Fabric/legacy interop, backdrop performance, launcher/splash and TV focus need actual Android device testing. No claim of completed functional regression testing, full visual overhaul, or app-wide live refraction.
- Verify streaming, downloads, casting/DLNA, providers, library/history, sync, TV controls, all themes and Android release signature. Existing external integrations may still depend on upstream endpoints. Do not claim runtime independence from every upstream service until these are verified.
- Run release workflow only after validation; do not replace an existing signing key.
