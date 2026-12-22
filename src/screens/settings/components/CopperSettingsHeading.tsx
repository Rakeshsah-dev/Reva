import React from 'react';
import {Platform, StyleSheet, View} from 'react-native';
import AppText from '../../../components/ui/Text';
import {useM3Colors} from '../../../theme/M3PaletteContext';

export default function CopperSettingsHeading({
  index,
  label,
  title,
  description,
}: {
  index: string;
  label: string;
  title: string;
  description?: string;
}) {
  const colors = useM3Colors();
  return (
    <View style={{gap: 7}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 9}}>
        <View style={{backgroundColor: colors.primary, width: 18, height: 2}} />
        <AppText role="labelSmallEmphasized" style={{color: colors.primary, letterSpacing: 1.2}}>
          {index} / {label}
        </AppText>
      </View>
      <AppText
        accessibilityRole="header"
        role="headlineLargeEmphasized"
        style={{
          color: colors.onBackground,
          ...(Platform.OS === 'android' ? {fontFamily: 'sans-serif-condensed'} : {}),
          letterSpacing: -0.3,
        }}>
        {title}
      </AppText>
      {description ? (
        <AppText role="bodySmall" style={{color: colors.onSurfaceVariant}}>
          {description}
        </AppText>
      ) : null}
      <View
        pointerEvents="none"
        style={{marginTop: 5, height: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant}}
      />
    </View>
  );
}
