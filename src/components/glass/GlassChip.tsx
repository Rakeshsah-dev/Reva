import React from 'react';
import {Pressable, StyleSheet, Text, ViewStyle} from 'react-native';
import {LIQUID_GLASS} from '../../theme/liquidGlass';
export default function GlassChip({label, selected=false, onPress, style}:{label:string;selected?:boolean;onPress?:()=>void;style?:ViewStyle}) {
  return <Pressable onPress={onPress} style={[styles.chip,selected&&styles.selected,style]}><Text style={[styles.text,selected&&{color:'#06121F'}]}>{label}</Text></Pressable>;
}
const styles=StyleSheet.create({chip:{paddingHorizontal:15,paddingVertical:9,borderRadius:999,borderWidth:1,borderColor:'rgba(255,255,255,0.17)',backgroundColor:'rgba(255,255,255,0.055)'},selected:{backgroundColor:LIQUID_GLASS.colors.cyan,borderColor:'rgba(255,255,255,0.65)'},text:{color:LIQUID_GLASS.colors.textSecondary,fontSize:13,fontWeight:'700'}});
