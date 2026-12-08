import React from 'react';
import {Platform, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {BlurView} from 'expo-blur';
import {isTV} from '../../lib/tv';

const LiquidBackground = ({baseColor='#050510',gradientColors}:{baseColor?:string;gradientColors?:readonly [string,string,string]|null}) => (
  <View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:baseColor}]}>
    <LinearGradient colors={gradientColors ? [...gradientColors] : ['#050510','#0B0920','#140A2E','#070713']} locations={gradientColors ? [0,0.5,1] : [0,0.38,0.72,1]} style={StyleSheet.absoluteFill}/>
    <View style={[styles.orb,styles.cyan]} />
    <View style={[styles.orb,styles.violet]} />
    <View style={[styles.orb,styles.pink]} />
    {!isTV && Platform.OS === 'ios' ? <BlurView tint="dark" intensity={32} style={StyleSheet.absoluteFill}/> : null}
    <LinearGradient colors={['rgba(255,255,255,0.035)','transparent','rgba(0,0,0,0.25)']} locations={[0,0.35,1]} style={StyleSheet.absoluteFill}/>
  </View>
);
const styles=StyleSheet.create({orb:{position:'absolute',width:260,height:260,borderRadius:200,opacity:0.13},cyan:{top:-125,right:-90,backgroundColor:'#00E5FF'},violet:{top:'34%',left:-190,backgroundColor:'#7C3AED',width:340,height:340,opacity:0.12},pink:{bottom:-170,right:-110,backgroundColor:'#F04DCE',width:300,height:300,opacity:0.08}});
export default React.memo(LiquidBackground);
