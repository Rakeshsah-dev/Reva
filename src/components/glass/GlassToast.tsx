import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import LiquidGlass from './LiquidGlass';
import {LIQUID_GLASS} from '../../theme/liquidGlass';
export default function GlassToast({message,visible=true}:{message:string;visible?:boolean}) { if(!visible)return null; return <View pointerEvents="none" style={styles.host}><LiquidGlass radius={999} intensity={28} style={styles.shell} contentStyle={styles.content}><Text style={styles.text}>{message}</Text></LiquidGlass></View>; }
const styles=StyleSheet.create({host:{position:'absolute',left:20,right:20,bottom:36,alignItems:'center',zIndex:9999},shell:{maxWidth:'100%'},content:{paddingHorizontal:18,paddingVertical:12},text:{color:LIQUID_GLASS.colors.text,fontWeight:'600'}});
