import {create} from 'zustand';

export const COPPER_HERO_ACCENT = '#FF693D';

export const normalizeCopperHeroAccent = (accent?: string): string => {
  if (!accent || !/^#[\da-f]{6}$/i.test(accent)) return COPPER_HERO_ACCENT;
  const channels = [1, 3, 5].map(offset => parseInt(accent.slice(offset, offset + 2), 16));
  const brightest = Math.max(...channels);
  const darkest = Math.min(...channels);
  if (brightest - darkest < 22) return COPPER_HERO_ACCENT;
  // Keep the indicator bright enough to read against the matte navigation rail.
  const weight = brightest < 182 ? (182 - brightest) / (255 - brightest) : 0;
  return `#${channels.map(value => Math.round(value + (255 - value) * weight).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
};

const useCopperHeroStore = create<{
  accent: string;
  setAccent: (accent?: string) => void;
}>(set => ({
  accent: COPPER_HERO_ACCENT,
  setAccent: accent => set(state => {
    const next = normalizeCopperHeroAccent(accent);
    return state.accent === next ? state : {accent: next};
  }),
}));

export default useCopperHeroStore;
