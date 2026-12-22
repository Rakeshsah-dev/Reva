import React, {type ReactNode} from 'react';
import {StyleSheet, View} from 'react-native';
import AppText from './Text';
import {useM3Colors} from '../../theme/M3PaletteContext';

interface SettingsSectionProps {title: string; children: ReactNode; headerAction?: ReactNode; index?: string;}

export const SettingsSectionHeading = ({title, headerAction, index}: Omit<SettingsSectionProps, 'children'>) => {
  const colors = useM3Colors();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10}}>
      {index ? (
        <AppText role="labelSmallEmphasized" style={{color: colors.primary, fontVariant: ['tabular-nums']}}>
          {index}
        </AppText>
      ) : (
        <View style={{width: 12, height: 2, backgroundColor: colors.primary}} />
      )}
      <AppText
        accessibilityRole="header"
        role="labelLargeEmphasized"
        style={{color: colors.onSurface, letterSpacing: 1.35, flexShrink: 1, textTransform: 'uppercase'}}>
        {title}
      </AppText>
      <View pointerEvents="none" style={{flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant}} />
      {headerAction}
    </View>
  );
};

const SettingsSection = ({title, children, headerAction, index}: SettingsSectionProps) => {
  const colors = useM3Colors();
  return (
    <View style={{marginBottom: 25}}>
      <SettingsSectionHeading title={title} headerAction={headerAction} index={index} />
      <View style={{backgroundColor: colors.surfaceContainerLow, borderRadius: 5, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.outlineVariant}}>
        {children}
      </View>
    </View>
  );
};
export default SettingsSection;
