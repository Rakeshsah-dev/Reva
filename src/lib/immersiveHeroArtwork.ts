type HeroArtwork = {background?: string; image?: string; poster?: string} | null | undefined;

/** A single full-bleed artwork surface, with a catalogue fallback on error. */
export function getImmersiveHeroArtwork(
  metadata: HeroArtwork,
  catalogueImage: string | undefined,
  failed: readonly string[] = [],
): string {
  return [metadata?.background, metadata?.image, metadata?.poster, catalogueImage]
    .find((uri): uri is string => typeof uri === 'string' && uri.length > 0 && !failed.includes(uri)) || '';
}

/** Shared layout and visibility bounds for the full-width Android hero. */
export const cinemaHeroHeight = (mobile: boolean, viewportHeight: number) =>
  mobile ? Math.min(620, Math.max(410, viewportHeight * 0.64)) : 410;
