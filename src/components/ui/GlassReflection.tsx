import React from 'react';
import {StyleSheet, View, type ViewStyle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {glassMaterial} from '../../theme/liquidGlass';

/** A clipped, non-interactive highlight. No view capture or text distortion. */
export default function GlassReflection({light, corners}: {
  light: boolean;
  corners?: Pick<ViewStyle, 'borderRadius' | 'borderTopLeftRadius' | 'borderTopRightRadius' | 'borderBottomLeftRadius' | 'borderBottomRightRadius'>;
}) {
  const glass = glassMaterial(light);
  return (
    <View pointerEvents="none" accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, corners, {overflow: 'hidden'}]}>
      <LinearGradient colors={[glass.highlight, glass.clear, glass.shadow]}
        locations={[0, 0.48, 1]} start={{x: 0.05, y: 0}}
        end={{x: 0.85, y: 1}} style={StyleSheet.absoluteFill} />
    </View>
  );
}
