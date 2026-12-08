import React, {ReactNode} from 'react';
import {ColorValue, Pressable, StyleSheet, Text as RNText, View, ViewStyle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isTV} from '../../lib/tv';
import {TVFocusable} from '../tv/TVFocusable';
import {useTVFocusBorderColor} from '../../lib/tv/useTVFocusBorderColor';

type ButtonVariant = 'filled'|'tonal'|'outlined'|'text'|'destructive'|'white';
interface ButtonProps {
  children: ReactNode; variant?: ButtonVariant; compact?: boolean; disabled?: boolean|null; onPress?:()=>void;
  style?:ViewStyle; testID?:string; containerColor?:ColorValue; contentColor?:ColorValue; hasTVPreferredFocus?:boolean;
  nextFocusUp?:number|null; nextFocusDown?:number|null; nextFocusLeft?:number|null; nextFocusRight?:number|null; onLayout?:(event:any)=>void;
}
const Button = React.forwardRef<View, ButtonProps>(({
  children, variant='filled', compact=false, disabled, onPress, style, testID, containerColor, contentColor,
  hasTVPreferredFocus, nextFocusUp, nextFocusDown, nextFocusLeft, nextFocusRight, onLayout,
}:ButtonProps, ref) => {
  const colors=useM3Colors(); const focusColor=useTVFocusBorderColor();
  const bg = containerColor ? String(containerColor) : variant==='filled' ? colors.primary : variant==='tonal' ? colors.secondaryContainer : variant==='destructive' ? colors.error : variant==='white' ? '#FFFFFF' : 'rgba(255,255,255,0.06)';
  const fg = contentColor ? String(contentColor) : variant==='filled' ? colors.onPrimary : variant==='tonal' ? colors.onSecondaryContainer : variant==='destructive' ? colors.onError : variant==='white' ? '#151525' : colors.primary;
  const outlined = variant==='outlined';
  const content = typeof children==='string' || typeof children==='number' ? <RNText style={{color:fg,fontSize:compact?13:15,fontWeight:'700'}}>{children}</RNText> : children;
  const baseStyle=[styles.base,compact&&styles.compact,{backgroundColor:bg,borderColor:outlined?'rgba(0,229,255,0.48)':'rgba(255,255,255,0.16)',borderWidth:outlined?1.2:1,opacity:disabled?0.42:1},style] as any;
  if(isTV) return <TVFocusable ref={ref} onLayout={onLayout} hasTVPreferredFocus={hasTVPreferredFocus} nextFocusUp={nextFocusUp??undefined} nextFocusDown={nextFocusDown??undefined} nextFocusLeft={nextFocusLeft??undefined} nextFocusRight={nextFocusRight??undefined} onPress={onPress} disabled={Boolean(disabled)} borderRadius={999} focusScale={1.05} testID={testID} accessibilityRole="button" style={[baseStyle,{borderColor:outlined?focusColor:'rgba(255,255,255,0.16)'}]}>{variant==='filled'?<LinearGradient pointerEvents="none" colors={['rgba(0,229,255,0.22)','rgba(124,58,237,0.16)']} style={StyleSheet.absoluteFill}/>:null}{content}</TVFocusable>;
  return <Pressable ref={ref as any} onLayout={onLayout} onPress={onPress} disabled={Boolean(disabled)} testID={testID} accessibilityRole="button" style={({pressed})=>[baseStyle,{transform:[{scale:pressed?0.985:1}]}]}>{variant==='filled'?<LinearGradient pointerEvents="none" colors={['rgba(0,229,255,0.20)','rgba(124,58,237,0.16)']} style={StyleSheet.absoluteFill}/>:null}{content}</Pressable>;
});
const styles=StyleSheet.create({base:{alignSelf:'flex-start',borderRadius:999,minWidth:80,minHeight:48,paddingHorizontal:22,paddingVertical:12,alignItems:'center',justifyContent:'center',overflow:'hidden'},compact:{minWidth:64,minHeight:40,paddingHorizontal:16,paddingVertical:8}});
export default Button;
