import React from 'react';
import {StyleSheet, TextInput, TextInputProps, View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import LiquidGlass from './LiquidGlass';
import {LIQUID_GLASS} from '../../theme/liquidGlass';
export default function GlassSearchBar(props:TextInputProps) {
 return <LiquidGlass radius={999} intensity={18} style={styles.shell} contentStyle={styles.content}><MaterialCommunityIcons name="magnify" size={21} color={LIQUID_GLASS.colors.cyan}/><TextInput {...props} placeholderTextColor={LIQUID_GLASS.colors.textSecondary} style={styles.input}/></LiquidGlass>;
}
const styles=StyleSheet.create({shell:{marginHorizontal:18},content:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,height:50,gap:12},input:{flex:1,color:LIQUID_GLASS.colors.text,fontSize:15,paddingVertical:0}});
