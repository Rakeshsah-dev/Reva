# Reva by Rakesh — redesign notes

## Identity
- App label: **Reva by Rakesh**
- Android application ID: `com.rakesh.reva`
- iOS bundle identifier default: `com.rakesh.reva`
- Expo slug/scheme: `reva-by-rakesh` / `reva`
- EAS owner/project: `phoenix16` / `98e3b668-bb5a-4709-80e5-6304465c09da`
- Developer credit: **Rakesh Sah**

## Visual system
- Midnight backgrounds (`#050510` → `#140A2E`)
- Cyan, blue, violet and pink light accents
- Translucent dark surfaces with blur, layered tint, specular edge highlights and touch/focus shimmer
- Reusable native components in `src/components/glass/`
- Central design tokens in `src/theme/liquidGlass.ts`
- Native frosted-glass fallback on TV/low-capability paths; reduced blur layers for performance

The inspiration repository `Rakeshsah-dev/liquidGL` is a DOM/WebGPU/WebGL renderer. Its optical design ideas (tinted glass, specular rims, bevels, chromatic accents and fluid interaction) are represented in native UI components; the web renderer is not injected into native React Native screens.

## Updated surfaces
- App-wide M3 palette and background
- Floating tab bar and selected tab lens
- Home hero brand mark and floating controls
- Search header, result cards and search field
- Poster cards and selection highlights
- Settings sections, shared surfaces, buttons and dialogs
- Player overlay, transport controls and title capsule
- TV banners, launcher icons and boot splash artwork

## Product behavior
- Kept the existing Vega streaming/provider engine, routes, state stores, playback, downloads, Google Cast/DLNA, provider extensions, synchronization and TV focus/remote behavior.
- Removed the About settings entry/route and app self-update startup popup/check.
- Provider and extension update services are retained.
- Added the visible Developer credit: Rakesh Sah.

## Build
1. `npm ci`
2. `npm run build:sandbox`
3. `npx expo prebuild --platform android --clean`
4. Build using the existing EAS/GitHub Actions workflow.

This source package has not yet been validated by a full native Android build in this environment. Run a device build before distributing an APK.
