import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View, useColorScheme} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {vars} from 'nativewind';
import {getMaterialColors} from '../platform/materialColors';
import {M3_COLOR_ROLES, roleToCssVar, type MaterialColors} from './colors';
import {
  createCoherentAccentRoles,
  createMinimalSurfaceRoles,
  DEFAULT_SEED,
} from './seeds';
import {resolveThemeBackground} from './backgrounds';
import {M3HostThemeContext, M3PaletteContext} from './M3PaletteContext';
import {ThemeBackdropContext} from './ThemeBackdropContext';
import useThemeStore from '../lib/zustand/themeStore';
import LiquidBackground from '../components/glass/LiquidBackground';

export const FIXED_THEME_PRIMARY = '#00E5FF';

const REVA_PALETTE: Partial<MaterialColors> = {
  primary: '#00E5FF', onPrimary: '#00252B', primaryContainer: '#123D58', onPrimaryContainer: '#B8F5FF', inversePrimary: '#006875',
  secondary: '#B99AFF', onSecondary: '#281047', secondaryContainer: '#39205F', onSecondaryContainer: '#E9D9FF',
  tertiary: '#FF78D8', onTertiary: '#4B073C', tertiaryContainer: '#681B55', onTertiaryContainer: '#FFD7F3',
  surfaceTint: '#00E5FF',
};

/** Reva's dark-first glass palette, while retaining the existing appearance preferences. */
export const M3ThemeProvider = ({children}: {children: React.ReactNode}) => {
  const primary = useThemeStore(state => state.primary);
  const source = useThemeStore(state => state.source);
  const mode = useThemeStore(state => state.mode);
  const backgroundStyle = useThemeStore(state => state.backgroundStyle);
  const systemColorScheme = useColorScheme();
  const resolvedScheme: 'dark'|'light' = mode === 'system'
    ? systemColorScheme === 'light' ? 'light' : 'dark'
    : mode;
  const resolvedBackground = useMemo(
    () => resolveThemeBackground(backgroundStyle, resolvedScheme),
    [backgroundStyle, resolvedScheme],
  );
  const backgroundBase = resolvedScheme === 'dark' && backgroundStyle === 'default'
    ? '#050510'
    : resolvedBackground.baseColor;

  const palette = useMemo<MaterialColors>(() => {
    const generatedPalette = getMaterialColors({
      scheme: resolvedScheme,
      seedColor: source === 'custom' ? primary : FIXED_THEME_PRIMARY,
    });
    const minimalSurfaces = createMinimalSurfaceRoles(resolvedScheme, backgroundBase);
    if (resolvedScheme === 'dark' && source !== 'custom') {
      return {...generatedPalette, ...REVA_PALETTE, ...minimalSurfaces};
    }
    if (source === 'custom' && (resolvedScheme === 'light' || primary.toUpperCase() === DEFAULT_SEED)) {
      return {
        ...generatedPalette,
        ...createCoherentAccentRoles(primary || DEFAULT_SEED, resolvedScheme),
        ...minimalSurfaces,
      };
    }
    return {...generatedPalette, ...minimalSurfaces};
  }, [backgroundBase, primary, resolvedScheme, source]);

  const hostTheme = useMemo(
    () => ({colorScheme: resolvedScheme, ...(source === 'custom' ? {seedColor: primary} : {})}),
    [primary, resolvedScheme, source],
  );
  const renderBackdrop = useCallback(() => {
    if (resolvedScheme === 'dark') {
      return <LiquidBackground baseColor={backgroundBase} gradientColors={resolvedBackground.gradientColors} />;
    }
    if (!resolvedBackground.gradientColors) return null;
    return <LinearGradient pointerEvents="none" colors={[...resolvedBackground.gradientColors]} locations={[0,0.45,1]} style={StyleSheet.absoluteFill}/>;
  }, [backgroundBase, resolvedBackground.gradientColors, resolvedScheme]);
  const style = useMemo(() => vars(Object.fromEntries(
    M3_COLOR_ROLES.map(role => [roleToCssVar(role), palette[role]]),
  )), [palette]);

  return (
    <M3HostThemeContext.Provider value={hostTheme}>
      <M3PaletteContext.Provider value={palette}>
        <ThemeBackdropContext.Provider value={renderBackdrop}>
          <View style={[{flex:1,backgroundColor:backgroundBase},style]}>{children}</View>
        </ThemeBackdropContext.Provider>
      </M3PaletteContext.Provider>
    </M3HostThemeContext.Provider>
  );
};

export {useM3Colors, useM3HostTheme} from './M3PaletteContext';
