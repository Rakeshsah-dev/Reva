import React, {useMemo, useRef, useState} from 'react';
import {PanResponder, StyleSheet, View, ViewStyle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {LIQUID_GLASS} from '../../theme/liquidGlass';

/** Lightweight controlled glass slider for compact custom controls. */
export default function GlassSlider({value,min=0,max=100,onValueChange,onSlidingComplete,disabled=false,style}:{value:number;min?:number;max?:number;onValueChange:(value:number)=>void;onSlidingComplete?: (value:number)=>void;disabled?:boolean;style?:ViewStyle}) {
  const [width,setWidth]=useState(1); const widthRef=useRef(1); widthRef.current=width;
  const clamp=(n:number)=>Math.max(min,Math.min(max,n));
  const toValue=(x:number)=>clamp(min+(Math.max(0,Math.min(widthRef.current,x))/Math.max(1,widthRef.current))*(max-min));
  const responder=useMemo(()=>PanResponder.create({onStartShouldSetPanResponder:()=>!disabled,onMoveShouldSetPanResponder:()=>!disabled,onPanResponderGrant:e=>onValueChange(toValue(e.nativeEvent.locationX)),onPanResponderMove:e=>onValueChange(toValue(e.nativeEvent.locationX)),onPanResponderRelease:e=>onSlidingComplete?.(toValue(e.nativeEvent.locationX))}),[disabled,min,max,onValueChange,onSlidingComplete]);
  const progress=Math.max(0,Math.min(1,(value-min)/Math.max(1,max-min)));
  return <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} {...responder.panHandlers} style={[styles.trackShell,style,{opacity:disabled?0.45:1}]}><View style={styles.track}/><LinearGradient colors={[LIQUID_GLASS.colors.cyan,LIQUID_GLASS.colors.violet]} start={{x:0,y:0}} end={{x:1,y:0}} style={[styles.fill,{width:`${progress*100}%`}]}/><View style={[styles.thumb,{left:`${progress*100}%`,marginLeft:-10}]}/></View>;
}
const styles=StyleSheet.create({trackShell:{height:32,justifyContent:'center',overflow:'visible'},track:{height:5,borderRadius:99,backgroundColor:'rgba(255,255,255,0.16)'},fill:{position:'absolute',left:0,height:5,borderRadius:99},thumb:{position:'absolute',width:20,height:20,borderRadius:10,backgroundColor:'#F5F7FF',borderWidth:2,borderColor:LIQUID_GLASS.colors.cyan,shadowColor:LIQUID_GLASS.colors.cyan,shadowOpacity:0.45,shadowRadius:7,elevation:5}});
