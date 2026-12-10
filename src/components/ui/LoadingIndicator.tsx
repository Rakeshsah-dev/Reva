import React from 'react';
import {ActivityIndicator, View, type ViewStyle} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
interface LoadingIndicatorProps {contained?: boolean; size?: number; color?: string; style?: ViewStyle}
export default function LoadingIndicator({contained=false,size=45,color,style}:LoadingIndicatorProps) {
 const colors=useM3Colors();
 return <View accessibilityRole="progressbar" style={[{width:size,height:size,alignSelf:'center',alignItems:'center',justifyContent:'center',borderRadius:size/2,borderWidth:contained?1:0,borderColor:'#A5F4FF55',backgroundColor:contained?colors.surfaceContainerHigh:'transparent'},style]}><ActivityIndicator size={Math.max(16,Math.round(size*.65))} color={color||colors.primary}/></View>;
}
