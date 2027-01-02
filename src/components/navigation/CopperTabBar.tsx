import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Keyboard, Pressable, StyleSheet, Text, View} from 'react-native';
import type {GlassTabItem} from './GlassTabBar';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {COPPER} from '../../theme/copperCinema';
import {isLightHex, mixHex} from '../../theme/seeds';

const icons = {
  home: 'home-outline',
  feed: 'compass-outline',
  search: 'magnify',
  watchlist: 'bookshelf',
  download: 'download-outline',
  settings: 'cog-outline',
} as const;

type Props = {
  items: GlassTabItem[];
  index: number;
  inset: number;
  showLabels: boolean;
  hideOnKeyboard: boolean;
  hidden: boolean;
  track: boolean;
  heroAccent: string;
  onPress: (index: number) => unknown;
  onLongPress: (index: number) => void;
};

export default function CopperTabBar({
  items, index, inset, showLabels, hideOnKeyboard, hidden, track, heroAccent, onPress, onLongPress,
}: Props) {
  const colors = useM3Colors();
  const [keyboard, setKeyboard] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [width, setWidth] = useState(0);
  const translation = useRef(new Animated.Value(0)).current;
  const first = useRef(true);
  const slot = width / Math.max(1, items.length);
  const baseAccent = items[index]?.icon === 'home' ? heroAccent : COPPER;
  const accent = isLightHex(colors.background) ? mixHex(baseAccent, '#121517', 0.37) : baseAccent;

  useEffect(() => {
    const up = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const down = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted) setReduceMotion(value);
    }).catch(() => {});
    return () => {mounted = false; up.remove(); down.remove(); motion.remove();};
  }, []);

  useEffect(() => {
    if (!slot) return;
    const x = slot * (index + 0.19);
    if (first.current || reduceMotion) {
      first.current = false;
      translation.setValue(x);
      return;
    }
    const animation = Animated.timing(translation, {
      toValue: x, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, reduceMotion, slot, translation]);

  if (hidden || (hideOnKeyboard && keyboard)) return null;
  return (
    <View
      accessibilityLabel="Reva tabs"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, {
        backgroundColor: colors.surfaceContainerLow,
        borderTopColor: track ? accent : colors.outlineVariant,
        paddingBottom: inset,
      }]}>
      {width > 0 && (
        <Animated.View pointerEvents="none" style={[styles.marker, {
          width: slot * 0.62,
          backgroundColor: accent,
          transform: [{translateX: translation}],
        }]} />
      )}
      <View style={styles.row}>
        {items.map((item, i) => {
          const active = index === i;
          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{selected: active}}
              accessibilityLabel={item.accessibilityLabel || item.label}
              key={item.key}
              onPress={() => onPress(i)}
              onLongPress={() => onLongPress(i)}
              android_ripple={{color: colors.outlineVariant}}
              style={styles.tab}>
              <MaterialCommunityIcons name={icons[item.icon as keyof typeof icons] ?? 'home-outline'} size={24} color={active ? accent : colors.onSurfaceVariant} />
              {showLabels ? <Text numberOfLines={1} style={[styles.label, {color: active ? colors.onSurface : colors.onSurfaceVariant, fontWeight: active ? '700' : '400'}]}>{item.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {borderTopWidth: StyleSheet.hairlineWidth},
  marker: {position: 'absolute', top: 0, left: 0, height: 3, borderBottomLeftRadius: 2, borderBottomRightRadius: 2},
  row: {flexDirection: 'row'},
  tab: {flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', paddingTop: 5, paddingBottom: 3},
  label: {fontSize: 11, textAlign: 'center', marginTop: 3},
});
