import React from 'react';
import {StyleSheet, Text, View, ViewStyle} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
export default function GlassHeader({title,subtitle,right,style}:{title:string;subtitle?:string;right?:React.ReactNode;style?:ViewStyle}) {
  const colors=useM3Colors();
  return <View style={[styles.row,style]}><View style={{flex:1}}><Text style={[styles.title,{color:colors.onBackground}]}>{title}</Text>{subtitle?<Text style={[styles.subtitle,{color:colors.onSurfaceVariant}]}>{subtitle}</Text>:null}</View>{right}</View>;
}
const styles=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',gap:16,paddingHorizontal:20,paddingVertical:14},title:{fontSize:25,fontWeight:'800',letterSpacing:-0.6},subtitle:{fontSize:13,marginTop:4}});
