import React from 'react';
import {View, type ViewProps, StyleSheet} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isTV} from '../../lib/tv';

type SurfaceLevel = 'lowest' | 'low' | 'default' | 'high' | 'highest';
interface SurfaceProps extends ViewProps {level?: SurfaceLevel; outlined?: boolean;}

const Surface = ({level = 'default', outlined = false, style, children, ...props}: SurfaceProps) => {
  const colors = useM3Colors();
  const backgrounds: Record<SurfaceLevel, string> = {
    lowest: colors.surfaceContainerLowest, low: colors.surfaceContainerLow,
    default: colors.surfaceContainer, high: colors.surfaceContainerHigh,
    highest: colors.surfaceContainerHighest,
  };
  return (
    <View {...props} style={[{
      backgroundColor: backgrounds[level],
      borderRadius: isTV ? 10 : 8,
      borderWidth: outlined ? 1 : isTV ? 0 : StyleSheet.hairlineWidth,
      borderColor: outlined ? colors.outline : colors.outlineVariant,
    }, style]}>
      {children}
    </View>
  );
};
export default Surface;
