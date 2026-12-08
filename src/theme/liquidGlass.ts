/** Reva's native liquid-glass design tokens. Keep visual values centralized. */
export const LIQUID_GLASS = {
  colors: {
    background: '#050510',
    backgroundRaised: '#0B0920',
    backgroundDeep: '#140A2E',
    surface: 'rgba(255,255,255,0.075)',
    surfaceStrong: 'rgba(255,255,255,0.12)',
    surfaceSoft: 'rgba(255,255,255,0.045)',
    border: 'rgba(222,235,255,0.20)',
    borderBright: 'rgba(255,255,255,0.38)',
    text: '#F5F7FF',
    textSecondary: '#A9B0D0',
    cyan: '#00E5FF',
    blue: '#3478FF',
    violet: '#7C3AED',
    pink: '#F04DCE',
    danger: '#FF647C',
    success: '#52E6B2',
  },
  blur: {subtle: 12, standard: 22, strong: 34},
  radius: {sm: 14, md: 20, lg: 28, xl: 34, pill: 999},
  spacing: {xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32},
  motion: {fast: 140, standard: 220, slow: 360},
} as const;

export const GLASS_EDGE_GRADIENT = [
  'rgba(255,255,255,0.48)',
  'rgba(0,229,255,0.22)',
  'rgba(124,58,237,0.30)',
  'rgba(255,255,255,0.12)',
];
