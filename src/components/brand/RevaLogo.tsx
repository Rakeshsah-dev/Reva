import React from 'react';
import {Image, StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
export default function RevaLogo({size=36,showWordmark=true,style}:{size?:number;showWordmark?:boolean;style?:StyleProp<ViewStyle>}) {
  const colors=useM3Colors();
  return <View style={[styles.row,style]}><Image source={require('../../../assets/reva-logo.png')} resizeMode="contain" style={{width:size,height:size}}/>{showWordmark?<Text style={[styles.wordmark,{fontSize:size*0.43,color:colors.onBackground}]}>REVA</Text>:null}</View>;
}
const styles=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',gap:9},wordmark:{fontWeight:'900',letterSpacing:2.2}});
