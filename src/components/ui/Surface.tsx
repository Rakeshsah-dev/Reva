import React from 'react';
import {View, ViewProps} from 'react-native';
import LiquidGlass from '../glass/LiquidGlass';
import {isTV} from '../../lib/tv';

type SurfaceLevel = 'lowest' | 'low' | 'default' | 'high' | 'highest';
interface SurfaceProps extends ViewProps {level?: SurfaceLevel; outlined?: boolean}

/** Shared surface now paints a restrained frosted-glass layer without changing child layout. */
const Surface = ({level='default', outlined=false, style, children, ...props}: SurfaceProps) => {
  const radius = isTV ? 24 : 26;
  const variant = level === 'highest' || level === 'high' ? 'strong' : level === 'lowest' ? 'soft' : 'regular';
  return (
    <LiquidGlass
      radius={radius}
      intensity={level === 'highest' ? 30 : 18}
      variant={variant}
      style={[{borderColor: outlined ? 'rgba(0,229,255,0.42)' : 'rgba(220,232,255,0.13)'}, style]}
      contentStyle={{flex: 1}}>
      <View {...props} style={[{flex: 1, borderRadius: radius, overflow: 'hidden'}, props.style]}>{children}</View>
    </LiquidGlass>
  );
};
export default Surface;
