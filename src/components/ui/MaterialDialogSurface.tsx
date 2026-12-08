import {BasicAlertDialog, Host, RNHostView} from '@expo/ui/jetpack-compose';
import React, {useEffect, useRef} from 'react';
import {
  BackHandler,
  Modal,
  Pressable,
  StyleSheet,
  TVFocusGuideView,
  View,
  ViewStyle,
} from 'react-native';
import {useM3Colors, useM3HostTheme} from '../../theme/M3PaletteContext';
import {isTV} from '../../lib/tv';
import LiquidGlass from '../glass/LiquidGlass';

interface MaterialDialogSurfaceProps {
  visible: boolean;
  children: React.ReactNode;
  dismissible?: boolean;
  onDismiss: () => void;
  style?: ViewStyle;
}

const MaterialDialogSurface = ({
  visible,
  children,
  dismissible = true,
  onDismiss,
  style,
}: MaterialDialogSurfaceProps) => {
  const colors = useM3Colors();
  const hostTheme = useM3HostTheme();
  const dialogFocusRef = useRef<React.ElementRef<typeof TVFocusGuideView>>(null);

  useEffect(() => {
    if (!isTV || !visible || !dismissible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => sub.remove();
  }, [visible, dismissible, onDismiss]);

  if (!visible) {
    return null;
  }

  if (isTV) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onShow={() => dialogFocusRef.current?.requestTVFocus()}
        onRequestClose={() => {
          if (dismissible) onDismiss();
        }}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.78)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}>
          {dismissible && (
            <Pressable
              focusable={false}
              accessible={false}
              style={StyleSheet.absoluteFill}
              onPress={onDismiss}
            />
          )}
          <LiquidGlass variant="strong" intensity={32} radius={26} style={{maxWidth:480,width:'90%'}} contentStyle={{flex:1}}>
          <TVFocusGuideView
            ref={dialogFocusRef}
            autoFocus
            trapFocusUp
            trapFocusDown
            trapFocusLeft
            trapFocusRight
            style={[
              {
                backgroundColor: 'rgba(16,13,38,0.35)',
                borderRadius: 24,
                maxWidth: 480,
                width: '100%',
                overflow: 'hidden',
                padding: 24,
                borderWidth: 1,
                borderColor: colors.outlineVariant,
                zIndex: 10,
              },
              style,
            ]}>
            {children}
          </TVFocusGuideView>
          </LiquidGlass>
        </View>
      </Modal>
    );
  }

  return (
    <View
      pointerEvents="box-none"
      style={{left: 0, position: 'absolute', top: 0, zIndex: 1000}}>
      <Host matchContents {...hostTheme}>
        <BasicAlertDialog
          onDismissRequest={() => {
            if (dismissible) {
              onDismiss();
            }
          }}>
          <RNHostView matchContents>
            <LiquidGlass variant="strong" intensity={32} radius={28} style={[{maxWidth:420,width:340},style]} contentStyle={{padding:24}}>
              {children}
            </LiquidGlass>
          </RNHostView>
        </BasicAlertDialog>
      </Host>
    </View>
  );
};

export default MaterialDialogSurface;
