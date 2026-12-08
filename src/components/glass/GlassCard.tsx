import React from 'react';
import {View, ViewProps} from 'react-native';
import LiquidGlass from './LiquidGlass';
const GlassCard = ({children, style, intensity=22, ...props}: ViewProps & {intensity?: number}) => (
  <LiquidGlass intensity={intensity} style={style} contentStyle={{flex: 1}}>
    <View {...props} style={{flex:1}}>{children}</View>
  </LiquidGlass>
);
export default GlassCard;
