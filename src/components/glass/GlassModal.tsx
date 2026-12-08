import React from 'react';
import {Modal, ModalProps, StyleSheet, View} from 'react-native';
import LiquidGlass from './LiquidGlass';
export default function GlassModal({children,visible,onRequestClose,...props}:ModalProps) {
 return <Modal transparent animationType="fade" visible={visible} onRequestClose={onRequestClose} {...props}><View style={styles.scrim}><LiquidGlass variant="strong" intensity={32} style={styles.panel} contentStyle={{padding:24}}>{children}</LiquidGlass></View></Modal>;
}
const styles=StyleSheet.create({scrim:{flex:1,backgroundColor:'rgba(2,2,12,0.76)',justifyContent:'center',alignItems:'center',padding:20},panel:{width:'100%',maxWidth:520}});
