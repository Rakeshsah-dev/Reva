# Reva rebuild — development snapshot

This is a full source tree derived from the original Vega archive through the fresh Reva foundation. It is not a verified finished redesign.

Changes in this snapshot: larger left-aligned phone hero, larger poster cards, new navigation glyphs, individually separated settings tiles, glass highlights on shared surfaces and icon buttons, touch-following highlight on navigation controls, redesigned search heading and details panel, dialog styling, CI syntax gate and debug signing fallback. Existing provider/player/download logic is retained, not regression tested.

Glass is simulated with gradients and animated highlights; true optical refraction is not implemented. Many upstream layouts, icons, TV assets and controls remain. No Android compilation, dependency installation, type check or device testing has been performed here. Do not interpret the syntax check as a successful build.

## Build
Extract, enter `reva`, create an empty GitHub repository, commit the source and push to main. Open Actions > Reva Android > run > Artifacts. Optional TMDB_API_KEY and PROXY_API_URL secrets are passed to the workflow. APK uses development signing unless configured otherwise; not suitable for production distribution.

## Acceptance checks still required
Phone and TV navigation, provider installation and switching, authorized media playback, downloads/resume, casting/DLNA, external apps, sync, settings, accessibility, reduced motion, all screen layouts, launcher and splash variants, release signing and performance. Preserve LICENSE and NOTICE.

## Branding revision
New custom R aperture mark, launcher foreground, all bundled splash raster densities and variants, TV banners, store logo and feature graphic. Shared shape and typography tokens and loading indicator updated. Existing upstream screenshots in store metadata are not current Reva screenshots. No genuine optical refraction or complete per-screen redesign is claimed. No APK build was run.
