import React from 'react';
import {View} from 'react-native';
import AppText from './Text';
import {useM3Colors} from '../../theme/M3PaletteContext';

export default function RevaScreenHeading({
  title,
  eyebrow,
}: {
  title: string;
  eyebrow: string;
}) {
  const colors = useM3Colors();

  return (
    <View style={{flexShrink: 1, minWidth: 0, gap: 3, borderLeftWidth: 2, borderLeftColor: colors.primary, paddingLeft: 12}}>
      <AppText
        role="labelSmallEmphasized"
        style={{
          color: colors.primary,
          letterSpacing: 2,
        }}>
        {eyebrow}
      </AppText>
      <AppText
        role="headlineLargeEmphasized"
        style={{
          color: colors.onBackground,
          letterSpacing: -0.8,
          fontFamily: 'sans-serif-condensed',
        }}>
        {title}
      </AppText>
    </View>
  );
}
