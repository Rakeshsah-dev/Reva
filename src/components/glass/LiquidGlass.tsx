import React, {useEffect} from 'react';
import Animated, {interpolate, useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import {Platform, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {BlurView} from 'expo-blur';
import LinearGradient from 'react-native-linear-gradient';
import {LIQUID_GLASS, GLASS_EDGE_GRADIENT} from '../../theme/liquidGlass';
import {isTV} from '../../lib/tv';

type Props = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  radius?: number;
  variant?: 'soft' | 'regular' | 'strong';
  focused?: boolean;
  disabled?: boolean;
};

/** Native frosted-glass surface. TV and low-capability devices use a gradient fallback. */
const LiquidGlass = ({
  children, style, contentStyle, intensity = 22, radius = 26,
  variant = 'regular', focused = false, disabled = false,
}: Props) => {
  const fill = variant === 'strong' ? 'rgba(20,17,45,0.80)' : variant === 'soft' ? 'rgba(18,18,38,0.44)' : 'rgba(17,15,38,0.58)';
  const shimmer = useSharedValue(0);
  useEffect(() => { shimmer.value = withTiming(focused ? 1 : 0, {duration: 240}); }, [focused, shimmer]);
  const shimmerStyle = useAnimatedStyle(() => ({opacity: interpolate(shimmer.value,[0,1],[0,0.72]), transform:[{translateX:interpolate(shimmer.value,[0,1],[-160,260])},{rotate:'-18deg'}]}));
  const pressIn = () => { shimmer.value = withTiming(1, {duration: 180}); };
  const pressOut = () => { shimmer.value = withTiming(focused ? 1 : 0, {duration: 360}); };
  const canBlur = !isTV && Platform.OS !== 'web' && !(Platform.OS === 'android' && Number(Platform.Version) < 31);
  return (
    <View onTouchStart={pressIn} onTouchEnd={pressOut} onTouchCancel={pressOut} style={[{borderRadius: radius, overflow: 'hidden', backgroundColor: fill, borderWidth: 1, borderColor: focused ? 'rgba(0,229,255,0.82)' : LIQUID_GLASS.colors.border}, style]}> 
      {canBlur ? (
        <BlurView pointerEvents="none" tint="dark" intensity={intensity} blurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined} style={StyleSheet.absoluteFill} />
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={focused ? ['rgba(0,229,255,0.17)', 'rgba(124,58,237,0.12)', 'rgba(255,255,255,0.035)'] : ['rgba(255,255,255,0.105)', 'rgba(255,255,255,0.018)', 'rgba(124,58,237,0.045)']}
        locations={[0, 0.48, 1]}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient pointerEvents="none" colors={GLASS_EDGE_GRADIENT} start={{x: 0, y: 0}} end={{x: 1, y: 1}} style={[StyleSheet.absoluteFill, {opacity: focused ? 0.62 : 0.30}]} />
      <Animated.View pointerEvents="none" style={[styles.shimmer, shimmerStyle]} />
      <View style={[{padding: 0, opacity: disabled ? 0.5 : 1}, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({shimmer:{position:'absolute',top:-40,bottom:-40,width:'34%',backgroundColor:'rgba(255,255,255,0.14)',zIndex:1}});

export default React.memo(LiquidGlass);
