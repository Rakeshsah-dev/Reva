// Shared Reva glass materials. These are reflective surfaces, not backdrop blur.
export const glassMaterial = (light: boolean) => ({
  rim: light ? 'rgba(24,24,32,0.13)' : 'rgba(255,255,255,0.19)',
  highlight: light ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.13)',
  clear: 'rgba(255,255,255,0)',
  shadow: light ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0.16)',
  overlay: light ? ['rgba(255,255,255,0.55)', 'rgba(245,245,249,0.38)'] :
    ['rgba(40,40,44,0.42)', 'rgba(12,12,15,0.32)'],
});
