# Reva by Rakesh — Liquid Glass redesign

This source tree is the Vega 5.7.0 application customized as Reva by Rakesh. The redesign keeps the existing React Native / React Navigation application and its streaming, provider, playback, download, cast, local content, and TV navigation code in place.

## Brand and build identity

- Display name: `Reva by Rakesh`
- Android application ID: `com.rakesh.reva`
- iOS bundle ID: `com.rakesh.reva`
- Expo slug: `reva-by-rakesh`
- URL scheme: `reva` (legacy Vega cast/deep-link schemes retained for compatibility)
- App version: `5.7.0`

## Liquid-glass foundation

- Shared design tokens: `src/theme/liquidGlass.ts`
- Native frosted surface and TV/low-capability fallback: `src/components/glass/LiquidGlass.tsx`
- Shared surface integration: `src/components/ui/Surface.tsx`
- Global atmospheric background: `src/components/glass/LiquidBackground.tsx`, mounted behind the navigation tree in `src/App.tsx` for dark appearance
- Shared glass components: `src/components/glass/`
- Floating glass navigation: `src/components/navigation/GlassTabBar.tsx`
- Search results use the glass surface and TV focus treatment.
- Reva logo is used by the home hero and app launcher/splash assets.

The native glass treatment uses blur where supported, translucent layered gradients, fine edge highlights, and a shimmer/focus treatment. TV and unsupported Android versions fall back to gradients rather than relying on expensive blur. Existing route names, data stores, provider execution, playback, and native integrations are intentionally retained.

## Reva-specific decisions

- The settings screen has a Reva section with `Developer — Rakesh Sah`.
- The About/settings update page is not registered in the app navigation.
- App self-update controls are not exposed in the settings navigation. Provider/extension updates remain available and are not disabled.
- Existing Followed Shows scheduling is retained; it is not an app-update control.

## Validation status

- `node --check app.config.js`: passed.
- Expo config evaluation: passed; confirmed Reva name, slug, Android package, and iOS bundle ID.
- Full ESLint/Jest/TypeScript checks were not run in this workspace because the installed `node_modules` directory is incomplete (`eslint` and Babel parser are unavailable). Build the app in the configured EAS/GitHub Actions environment after installing dependencies from `package-lock.json`.

## Build

Install dependencies with `npm ci`, then run the repository's Android build workflow or `npx expo prebuild --platform android` followed by the project's Gradle build. Do not commit signing keys or local environment files.
