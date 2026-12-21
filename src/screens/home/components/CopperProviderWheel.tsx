import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  findNodeHandle,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import AppText from '../../../components/ui/Text';
import {TVFocusable, TVFocusGuide} from '../../../components/tv';
import {providerOrderKey} from '../../../lib/providerOrder';
import {settingsStorage} from '../../../lib/storage';
import type {ProviderExtension} from '../../../lib/storage/extensionStorage';
import {isTV} from '../../../lib/tv';
import {useTVRemote} from '../../../lib/tv/useTVRemote';
import {COPPER_HERO_ACCENT} from '../../../lib/zustand/copperHeroStore';
import {WHEEL_ROW_HEIGHT as ROW, WHEEL_WINDOW_ROWS, createWheelSettleQueue, wheelIndex} from './providerWheelMath';

interface Props {
  providers: ProviderExtension[];
  active: ProviderExtension;
  onClose: () => void;
  onSelect: (provider: ProviderExtension) => void;
  onManage: () => void;
  onReorder?: () => void;
}

const tint = COPPER_HERO_ACCENT;
const ivory = '#F4E8D9';
const base = '#171A1C';


export default function CopperProviderWheel({providers, active, onClose, onSelect, onManage, onReorder}: Props) {
  const {bottom} = useSafeAreaInsets();
  const {height} = useWindowDimensions();
  const rowHeight = height < 615 ? 46 : ROW;
  const viewportHeight = rowHeight * WHEEL_WINDOW_ROWS;
  const initial = useRef(Math.max(0, providers.findIndex(p => providerOrderKey(p) === providerOrderKey(active))));
  const [center, setCenter] = useState(initial.current);
  const [tvWheelFocused, setTVWheelFocused] = useState(true);
  const wheelRef = useRef<View>(null);
  const closeRef = useRef<View>(null);
  const manageRef = useRef<View>(null);
  const [wheelNode, setWheelNode] = useState<number | null>(null);
  const [closeNode, setCloseNode] = useState<number | null>(null);
  const [manageNode, setManageNode] = useState<number | null>(null);
  const scroll = useRef<ScrollView>(null);
  const y = useRef(new Animated.Value(initial.current * rowHeight)).current;
  const offset = useRef(initial.current * rowHeight);
  const positioned = useRef(false);
  const initialOffset = useRef({x: 0, y: initial.current * rowHeight}).current;
  const tvTarget = useRef(initial.current);
  const committed = useRef(providerOrderKey(active));
  const intentional = useRef(false);
  const dragging = useRef(false);
  const momentum = useRef(false);
  const settle = useRef(createWheelSettleQueue()).current;

  const clearSettle = useCallback(() => settle.cancel(), [settle]);

  useEffect(() => clearSettle, [clearSettle]);

  const commit = useCallback((position: number) => {
    if (!intentional.current) return;
    const index = wheelIndex(position, providers.length, rowHeight);
    const item = providers[index];
    intentional.current = false;
    if (!item) return;
    setCenter(index);
    const key = providerOrderKey(item);
    if (key === committed.current) return;
    committed.current = key;
    if (!isTV && settingsStorage.isHapticFeedbackEnabled()) {
      ReactNativeHapticFeedback.trigger('effectTick', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }
    onSelect(item);
  }, [onSelect, providers, rowHeight]);

  const scheduleSettle = useCallback(() => {
    clearSettle();
    if (!intentional.current || dragging.current || momentum.current) return;
    settle.schedule(() => {
      if (dragging.current || momentum.current) return;
      commit(isTV ? tvTarget.current * rowHeight : offset.current);
    });
  }, [clearSettle, commit, rowHeight, settle]);

  const goTo = useCallback((index: number) => {
    if (index < 0 || index >= providers.length) return;
    intentional.current = true;
    tvTarget.current = index;
    scroll.current?.scrollTo({y: index * rowHeight, animated: true});
    if (isTV) setCenter(index);
    else if (Math.abs(offset.current - index * rowHeight) < 1) offset.current = index * rowHeight;
    scheduleSettle();
  }, [providers.length, rowHeight, scheduleSettle]);

  useTVRemote(event => {
    if (!tvWheelFocused || event.eventKeyAction === 1) return;
    if (event.eventType === 'up') goTo(tvTarget.current - 1);
    if (event.eventType === 'down') goTo(tvTarget.current + 1);
  }, isTV && tvWheelFocused);

  const onScroll = Animated.event(
    [{nativeEvent: {contentOffset: {y}}}],
    {
      useNativeDriver: true,
      listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = event.nativeEvent.contentOffset.y;
        const index = wheelIndex(offset.current, providers.length, rowHeight);
        if (!isTV && index >= 0) setCenter(current => current === index ? current : index);
        scheduleSettle();
      },
    },
  );

  const wheel = (
    <>
      <Animated.ScrollView
        ref={scroll}
        accessible={false}
        accessibilityElementsHidden={isTV}
        importantForAccessibility={isTV ? 'no-hide-descendants' : 'auto'}
        contentContainerStyle={{paddingVertical: rowHeight * Math.floor(WHEEL_WINDOW_ROWS / 2)}}
        contentOffset={initialOffset}
        onContentSizeChange={() => {
          if (positioned.current) return;
          positioned.current = true;
          scroll.current?.scrollTo({y: initial.current * rowHeight, animated: false});
        }}
        scrollEnabled={!isTV}
        snapToInterval={rowHeight}
        decelerationRate="fast"
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={() => {intentional.current = true; dragging.current = true; clearSettle();}}
        onScrollEndDrag={event => {offset.current = event.nativeEvent.contentOffset.y; dragging.current = false; scheduleSettle();}}
        onMomentumScrollBegin={() => {momentum.current = true; clearSettle();}}
        onMomentumScrollEnd={event => {
          offset.current = event.nativeEvent.contentOffset.y;
          momentum.current = false;
          scheduleSettle();
        }}>
        {providers.map((item, index) => {
          const stops = [-2, -1, 0, 1, 2].map(delta => (index + delta) * rowHeight);
          return (
            <Pressable
              key={providerOrderKey(item)}
              focusable={!isTV}
              disabled={isTV}
              accessibilityRole="button"
              accessibilityState={{selected: index === center}}
              accessibilityLabel={item.display_name}
              onPress={() => goTo(index)}
              style={[styles.row, {height: rowHeight}]}>
              <Animated.View style={{
                width: '100%',
                opacity: y.interpolate({inputRange: stops, outputRange: [0.24, 0.58, 1, 0.58, 0.24], extrapolate: 'clamp'}),
                transform: [
                  {perspective: 400},
                  {rotateX: y.interpolate({inputRange: stops, outputRange: ['-50deg', '-23deg', '0deg', '23deg', '50deg'], extrapolate: 'clamp'})},
                  {scale: y.interpolate({inputRange: stops, outputRange: [0.67, 0.82, 1, 0.82, 0.67], extrapolate: 'clamp'})},
                ],
              }}>
                <AppText role="headlineSmallEmphasized" numberOfLines={1} style={styles.name}>{item.display_name}</AppText>
              </Animated.View>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
      <LinearGradient pointerEvents="none" colors={[base, '#171A1C00']} style={[styles.topFade, {height: rowHeight * 1.4}]} />
      <LinearGradient pointerEvents="none" colors={['#171A1C00', base]} style={[styles.bottomFade, {height: rowHeight * 1.4}]} />
      <View pointerEvents="none" style={[styles.lane, {top: (viewportHeight - rowHeight) / 2, height: rowHeight}]} />
    </>
  );

  return (
    <Modal animationType="fade" onRequestClose={onClose} statusBarTranslucent transparent visible>
      <View style={styles.overlay}>
        <Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={onClose} style={StyleSheet.absoluteFill} focusable={false} />
        <TVFocusGuide trapFocusLeft trapFocusRight trapFocusUp trapFocusDown style={[styles.sheet, {paddingBottom: Math.max(20, bottom)}]}>
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <AppText role="headlineSmallEmphasized" style={styles.ink}>Switch provider</AppText>
            <TVFocusable ref={closeRef} registerScreenFocus={false} accessibilityRole="button"
              accessibilityLabel="Close provider wheel" onPress={onClose} style={styles.close}
              nextFocusDown={wheelNode} onLayout={() => {if (isTV) setCloseNode(findNodeHandle(closeRef.current));}}>
              <MaterialCommunityIcons name="close" size={24} color={ivory} />
            </TVFocusable>
          </View>
          {isTV ? (
            <TVFocusable
              ref={wheelRef}
              registerScreenFocus={false}
              hasTVPreferredFocus
              nextFocusUp={wheelNode}
              nextFocusDown={wheelNode}
              nextFocusLeft={closeNode}
              nextFocusRight={manageNode}
              onLayout={() => setWheelNode(findNodeHandle(wheelRef.current))}
              style={[styles.wheel, {height: viewportHeight}]}
              accessibilityRole="adjustable"
              accessibilityLabel={`Providers, ${providers[center]?.display_name ?? ''}. Use up or down to switch, right to manage.`}
              onFocus={() => setTVWheelFocused(true)}
              onBlur={() => setTVWheelFocused(false)}>
              {wheel}
            </TVFocusable>
          ) : <View style={[styles.wheel, {height: viewportHeight}]}>{wheel}</View>}
          <AppText role="labelMedium" style={styles.hint}>Scroll to switch automatically</AppText>
          <View style={styles.actions}>
          {onReorder && <TVFocusable registerScreenFocus={false} accessibilityRole="button" onPress={onReorder} style={styles.manage}>
            <AppText role="labelLargeEmphasized" style={styles.ink}>Reorder</AppText>
          </TVFocusable>}
          <TVFocusable ref={manageRef} registerScreenFocus={false} accessibilityRole="button" onPress={onManage} style={styles.manage}
            nextFocusUp={wheelNode} nextFocusLeft={wheelNode} onLayout={() => {if (isTV) setManageNode(findNodeHandle(manageRef.current));}}>
            <AppText role="labelLargeEmphasized" style={{color: tint}}>Manage providers</AppText>
            <MaterialCommunityIcons name="chevron-right" size={19} color={tint} />
          </TVFocusable>
          </View>
        </TVFocusGuide>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.67)', justifyContent: 'flex-end'},
  sheet: {backgroundColor: base, borderWidth: StyleSheet.hairlineWidth, borderColor: '#675247', borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 22, alignSelf: 'center', width: '100%', maxWidth: 490},
  handle: {alignSelf: 'center', marginTop: 9, height: 3, width: 36, backgroundColor: '#74655E', borderRadius: 3},
  titleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 5},
  close: {minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center'},
  ink: {color: ivory},
  wheel: {overflow: 'hidden', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#3B3330', borderRadius: 12},
  row: {justifyContent: 'center', paddingHorizontal: 15},
  name: {color: ivory, fontSize: 27, fontWeight: '800', textAlign: 'center'},
  lane: {position: 'absolute', left: 7, right: 7, borderColor: tint, borderWidth: 1.4, borderRadius: 7},
  topFade: {position: 'absolute', top: 0, left: 0, right: 0},
  bottomFade: {position: 'absolute', bottom: 0, left: 0, right: 0},
  hint: {color: '#B8ABA0', textAlign: 'center', marginTop: 10},
  actions: {flexDirection: 'row', justifyContent: 'center', gap: 22},
  manage: {minHeight: 46, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 4},
});
