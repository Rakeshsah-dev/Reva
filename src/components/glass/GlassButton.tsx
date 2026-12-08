import React from 'react';
import {Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {LIQUID_GLASS} from '../../theme/liquidGlass';
import {TVFocusable} from '../tv/TVFocusable';
import {isTV} from '../../lib/tv';

type Props = Omit<PressableProps, 'children'|'style'> & {label: string; icon?: React.ReactNode; variant?: 'primary'|'glass'|'quiet'; compact?: boolean; style?: StyleProp<ViewStyle>};
const GlassButton = ({label, icon, variant='primary', compact=false, style, disabled, ...props}: Props) => {
  const body = (
    <View style={[styles.inner, compact && styles.compact, variant==='primary' && styles.primary, variant==='quiet' && styles.quiet]}>
      {variant === 'primary' ? <LinearGradient colors={[LIQUID_GLASS.colors.cyan, LIQUID_GLASS.colors.violet]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill} /> : null}
      {icon}
      <Text style={[styles.label, variant==='primary' && {color:'#06121F'}]}>{label}</Text>
    </View>
  );
  if (isTV) return <TVFocusable onPress={props.onPress} disabled={disabled} borderRadius={999} focusScale={1.05} style={[styles.wrap, style]}>{body}</TVFocusable>;
  return <Pressable {...props} disabled={disabled} style={[styles.wrap, style]}>{({pressed})=><View style={{opacity:disabled?0.45:1,transform:[{scale:pressed?0.98:1}]}}>{body}</View>}</Pressable>;
};
const styles=StyleSheet.create({wrap:{borderRadius:999,overflow:'hidden',alignSelf:'flex-start'},inner:{minHeight:48,paddingHorizontal:22,paddingVertical:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,borderRadius:999,backgroundColor:'rgba(255,255,255,0.09)',borderWidth:1,borderColor:'rgba(255,255,255,0.22)'},compact:{minHeight:38,paddingHorizontal:16,paddingVertical:8},primary:{borderColor:'rgba(255,255,255,0.36)'},quiet:{backgroundColor:'transparent',borderColor:'transparent'},label:{color:LIQUID_GLASS.colors.text,fontSize:14,fontWeight:'700',letterSpacing:0.15}});
export default GlassButton;
