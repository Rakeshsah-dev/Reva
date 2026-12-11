import React from 'react';
import {View, type ViewProps, StyleSheet} from 'react-native';
import {isLightHex} from '../../theme/seeds';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {glassMaterial} from '../../theme/liquidGlass';
import {isTV} from '../../lib/tv';
import GlassReflection from './GlassReflection';

type SurfaceLevel = 'lowest' | 'low' | 'default' | 'high' | 'highest';
interface SurfaceProps extends ViewProps {level?: SurfaceLevel; outlined?: boolean;}

const Surface = ({level = 'default', outlined = false, style, children, ...props}: SurfaceProps) => {
  const colors = useM3Colors();
  const light = isLightHex(colors.background);
  const glass = glassMaterial(light);
  const backgrounds: Record<SurfaceLevel, string> = {
    lowest: colors.surfaceContainerLowest, low: colors.surfaceContainerLow,
    default: colors.surfaceContainer, high: colors.surfaceContainerHigh,
    highest: colors.surfaceContainerHighest,
  };
  const flat = StyleSheet.flatten(style) || {};
  const corners = {
    borderRadius: flat.borderRadius ?? 26,
    borderTopLeftRadius: flat.borderTopLeftRadius,
    borderTopRightRadius: flat.borderTopRightRadius,
    borderBottomLeftRadius: flat.borderBottomLeftRadius,
    borderBottomRightRadius: flat.borderBottomRightRadius,
  };
  return (
    <View {...props} style={[{
      backgroundColor: backgrounds[level],
      borderRadius: isTV ? 24 : 26,
      borderWidth: outlined ? 1 : isTV ? 0 : StyleSheet.hairlineWidth,
      borderColor: outlined ? colors.outline : glass.rim,
    }, style]}>
      {!isTV && <GlassReflection light={light} corners={corners} />}
      {children}
    </View>
  );
};
export default Surface;
