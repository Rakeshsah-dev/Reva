import React from 'react';
import {StyleSheet, View} from 'react-native';
import AppText from '../../components/ui/Text';
import {useM3Colors} from '../../theme/M3PaletteContext';

export default function CinemaHeading({
  index,
  eyebrow,
  title,
  children,
}: {
  index: string;
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  const colors = useM3Colors();

  return (
    <View style={styles.root}>
      <View style={styles.masthead}>
        <View style={[styles.index, {backgroundColor: colors.primary}]}>
          <AppText role="labelSmallEmphasized" style={[styles.number, {color: colors.onPrimary}]}>
            {index}
          </AppText>
        </View>
        <AppText role="labelMediumEmphasized" style={[styles.eyebrow, {color: colors.onSurfaceVariant}]}>
          {eyebrow}
        </AppText>
      </View>
      <AppText accessibilityRole="header" role="headlineLargeEmphasized" numberOfLines={2}
        style={[styles.title, {color: colors.onBackground}]}>
        {title}
      </AppText>
      {children}
      <View pointerEvents="none" style={[styles.rule, {backgroundColor: colors.outlineVariant}]}>
        <View style={[styles.hash, {backgroundColor: colors.primary}]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {alignSelf: 'stretch', minWidth: 0},
  masthead: {flexDirection: 'row', alignItems: 'center', gap: 9},
  index: {paddingVertical: 3, paddingHorizontal: 6, borderRadius: 2},
  number: {fontVariant: ['tabular-nums']},
  eyebrow: {textTransform: 'uppercase', letterSpacing: 2},
  title: {marginTop: 7, marginBottom: 8, fontWeight: '800', letterSpacing: -1},
  rule: {height: StyleSheet.hairlineWidth, marginTop: 5},
  hash: {width: 44, height: 2},
});
