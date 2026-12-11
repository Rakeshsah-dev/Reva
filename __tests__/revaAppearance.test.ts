import {describe, expect, it} from '@jest/globals';
import {glassMaterial} from '../src/theme/liquidGlass';
import {resolveThemeBackground} from '../src/theme/backgrounds';
import {searchSettings} from '../src/screens/settings/settingsSearch';
const phone = {isTV: false, isPlayStore: false, isIOS: false};
describe('Reva appearance', () => {
  it('distinguishes neutral dark and AMOLED backgrounds', () => {
    expect(resolveThemeBackground('reva-dark', 'dark').baseColor).toBe('#141414');
    expect(resolveThemeBackground('default', 'dark').baseColor).toBe('#000000');
  });
  it('uses theme-specific reflective rims', () => {
    expect(glassMaterial(true).rim).not.toBe(glassMaterial(false).rim);
  });
  it('exposes optical fallback controls but not application update controls', () => {
    expect(searchSettings('Optical refraction', phone)).toContainEqual(expect.objectContaining({route: 'Appearance'}));
    expect(searchSettings('Check for OTA update', phone)).toEqual([]);
    expect(searchSettings('Check for updates', phone)).toEqual([]);
    expect(searchSettings('Provider Manager', phone)).toContainEqual(expect.objectContaining({route: 'Extensions'}));
  });
});
