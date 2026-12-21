import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, StyleSheet, Text, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {COPPER_PLAYER} from '../../theme/copperPlayer';

export const BUFFER_VISIBILITY_DELAY_MS = 270;
const SPOKES = Array.from({length: 5}, (_, n) => n * (2 * Math.PI / 5));

const Reel = ({size, spin, testID}: {size: number; spin: Animated.AnimatedInterpolation<string>; testID: string}) => (
  <Animated.View testID={testID} style={{transform: [{rotate: spin}]}}>
    <Svg width={size} height={size} viewBox="0 0 34 34">
      <Circle cx={17} cy={17} r={15} fill={COPPER_PLAYER.ink} stroke={COPPER_PLAYER.copper} strokeWidth={1.7} />
      <Circle cx={17} cy={17} r={2} fill={COPPER_PLAYER.ivory} />
      {SPOKES.map(angle => (
        <Circle key={angle} cx={17 + 8.5 * Math.cos(angle)} cy={17 + 8.5 * Math.sin(angle)}
          r={2.5} stroke={COPPER_PLAYER.copper} strokeWidth={1.15} fill="none" />
      ))}
    </Svg>
  </Animated.View>
);

export default function TwinReelsBuffering({
  active,
  label = 'Buffering…',
  offset = 0,
}: {
  active: boolean;
  label?: string;
  offset?: number;
}) {
  const [elapsed, setElapsed] = useState(false);
  // Stay still until we know the device's accessibility preference.
  const [reduceMotion, setReduceMotion] = useState(true);
  const spin = useRef(new Animated.Value(0)).current;
  const visible = active && elapsed;

  useEffect(() => {
    if (!active) {
      setElapsed(false);
      return;
    }
    const timer = setTimeout(() => setElapsed(true), BUFFER_VISIBILITY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    let live = true;
    let receivedChange = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      receivedChange = true;
      setReduceMotion(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (live && !receivedChange) setReduceMotion(value);
    }).catch(() => {});
    return () => {
      live = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible || reduceMotion) {
      spin.setValue(0);
      return;
    }
    const animation = Animated.loop(Animated.timing(spin, {
      toValue: 1,
      duration: 1750,
      easing: Easing.linear,
      useNativeDriver: true,
      isInteraction: false,
    }));
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, spin, visible]);

  if (!visible) return null;
  const left = spin.interpolate({inputRange: [0, 1], outputRange: ['0deg', '360deg']});
  const right = spin.interpolate({inputRange: [0, 1], outputRange: ['36deg', '396deg']});
  return (
    <View pointerEvents="none" style={styles.overlay}>
      <View accessible accessibilityLabel={label} accessibilityLiveRegion="polite"
        testID="twin-reels-buffering" style={[styles.badge, offset ? {transform: [{translateY: offset}]} : undefined]}>
        <View style={styles.reels} importantForAccessibility="no-hide-descendants">
          <View style={styles.belt} />
          <Reel testID="twin-reels-left" size={33} spin={left} />
          <Reel testID="twin-reels-right" size={27} spin={right} />
        </View>
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', zIndex: 80},
  badge: {
    alignItems: 'center', gap: 4, paddingHorizontal: 11, paddingVertical: 6,
    borderRadius: 7, borderWidth: StyleSheet.hairlineWidth,
    borderColor: COPPER_PLAYER.edge, backgroundColor: COPPER_PLAYER.panel,
  },
  reels: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3},
  belt: {
    position: 'absolute', width: 35, left: 17, height: 22,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: COPPER_PLAYER.copper,
  },
  label: {color: COPPER_PLAYER.ivory, fontSize: 11, fontWeight: '600', letterSpacing: 0.45},
});
