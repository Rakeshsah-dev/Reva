import React from 'react';
import {StyleSheet, View, Pressable, type ViewStyle, type StyleProp} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {useSharedValue, useAnimatedStyle, withSpring, withTiming} from 'react-native-reanimated';

export function GlassLight() {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <LinearGradient colors={['#FFFFFF26','#8271D014','#59DDF51A']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  </View>;
}
export function GlassPress({children,onPress,onLongPress,style,label,selected}: {children:React.ReactNode;onPress:()=>void;onLongPress?:()=>void;style?:StyleProp<ViewStyle>;label?:string;selected?:boolean}) {
  const scale=useSharedValue(1);
  const light=useSharedValue(0);
  const x=useSharedValue(0); const y=useSharedValue(0);
  const lens=useAnimatedStyle(()=>({opacity:light.value,transform:[{translateX:x.value-36},{translateY:y.value-36}]}));
  const motion=useAnimatedStyle(()=>({transform:[{scale:scale.value}]}));
  const shine=useAnimatedStyle(()=>({opacity:light.value}));
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected}} onPress={onPress} onLongPress={onLongPress} onPressIn={e=>{x.value=e.nativeEvent.locationX;y.value=e.nativeEvent.locationY;scale.value=withSpring(.94);light.value=withTiming(1)}} onTouchMove={e=>{x.value=e.nativeEvent.locationX;y.value=e.nativeEvent.locationY}} onPressOut={()=>{scale.value=withSpring(1);light.value=withSpring(0)}} style={style}>
    <Animated.View style={[{alignItems:'center',justifyContent:'center',width:'100%',height:'100%',overflow:'hidden',borderRadius:24},motion]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#A78BFA35',borderRadius:24},shine]}/><Animated.View pointerEvents="none" style={[{position:"absolute",left:0,top:0,width:72,height:72,borderRadius:36,backgroundColor:"#FFFFFF30",borderWidth:1,borderColor:"#FFFFFF70"},lens]}/>{children}
    </Animated.View>
  </Pressable>;
}
