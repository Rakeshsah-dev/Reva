import React from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {isTV} from '../../lib/tv';
import {SettingsSearchScrollView, useSettingsSearchTarget} from './SettingsSearchTarget';
import SettingsSection from './SettingsSection';
import {useSettingsTopBlur} from './SettingsTopBlur';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';
import {scheduleDeferredRender} from '../../lib/performance/idleWork';
import {useFloatingTabBarInset} from '../navigation/FloatingTabBarInsetContext';
import {useThemeBackdrop} from '../../theme/ThemeBackdropContext';

// React.Children does not descend into fragments: flatten them explicitly so
// platform/conditional groups do not mount a whole section as one list row.
export const flattenSettingsChildren = (children: React.ReactNode): React.ReactNode[] =>
  React.Children.toArray(children).flatMap(child =>
    React.isValidElement<{children?: React.ReactNode}>(child) && child.type === React.Fragment
      ? flattenSettingsChildren(child.props.children)
      : [child],
  );

// Row and section windowing keeps native controls outside the initial viewport
// out of the cold mount. TV retains a continuous tree for directional focus.
const SettingsPage = ({children, searchFallback}: {
  children: React.ReactNode;
  searchFallback?: Readonly<Record<string, string>>;
}) => {
  const ThemeBackdrop = useThemeBackdrop();
  const colors = useM3Colors();
  const searchTarget = useSettingsSearchTarget();
  const floatingTabBarInset = useFloatingTabBarInset();
  const {topInset, onScroll: handleTopBlurScroll, blurElement} = useSettingsTopBlur();
  const [ready, setReady] = React.useState(isTV);
  React.useEffect(() => {
    if (isTV || searchTarget) return;
    // Keep native control mounts out of the navigation animation.
    return scheduleDeferredRender(() => setReady(true));
  }, [searchTarget]);
  const items = flattenSettingsChildren(children);
  if (isTV || searchTarget) {
    return (
      <View className="flex-1 bg-m3-background">
        <ThemeBackdrop />
        <SettingsSearchScrollView searchFallback={searchFallback} focusable={false} accessible={false}
          className="h-full w-full"
          showsVerticalScrollIndicator={false}
          onScroll={handleTopBlurScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{paddingBottom: 40 + floatingTabBarInset, paddingTop: 20 + topInset}}>
          <View style={{paddingHorizontal: 20}}>{items}</View>
        </SettingsSearchScrollView>
        {blurElement}
      </View>
    );
  }
  const rows = items.flatMap<React.ReactNode>(item => {
    if (!React.isValidElement<{title: string; children: React.ReactNode; headerAction?: React.ReactNode}>(item) || item.type !== SettingsSection) return [item];
    const sectionRows = flattenSettingsChildren(item.props.children);
    return [
      <View
        key={String(item.key) + ':title'}
        style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10}}>
        <View style={{width: 12, height: 2, backgroundColor: colors.primary}} />
        <AppText accessibilityRole="header" role="labelLargeEmphasized" style={{color: colors.onSurface, letterSpacing: 1.35, textTransform: 'uppercase', flexShrink: 1}}>{item.props.title}</AppText>
        <View style={{flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant}} />
        {item.props.headerAction}
      </View>,
      ...sectionRows.map((child, index) => (
        <View key={String(item.key) + ':row:' + index}
          style={{
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.outlineVariant,
            borderLeftWidth: StyleSheet.hairlineWidth,
            borderRightWidth: StyleSheet.hairlineWidth,
            borderTopWidth: index === 0 ? StyleSheet.hairlineWidth : 0,
            borderBottomWidth: index === sectionRows.length - 1 ? StyleSheet.hairlineWidth : 0,
            borderTopLeftRadius: index === 0 ? 5 : 0,
            borderTopRightRadius: index === 0 ? 5 : 0,
            borderBottomLeftRadius: index === sectionRows.length - 1 ? 5 : 0,
            borderBottomRightRadius: index === sectionRows.length - 1 ? 5 : 0,
            marginBottom: index === sectionRows.length - 1 ? 24 : 0,
          }}>{child}</View>
      )),
    ];
  });
  return (
    <View className="flex-1 bg-m3-background">
      <ThemeBackdrop />
      <FlatList
        className="flex-1 w-full"
        data={ready ? rows : rows.slice(0, 4)}
        renderItem={({item}) => <>{item}</>}
        keyExtractor={(item, index) =>
          React.isValidElement(item) && item.key !== null ? String(item.key) : String(index)
        }
        initialNumToRender={4}
        maxToRenderPerBatch={1}
        updateCellsBatchingPeriod={50}
        windowSize={3}
        removeClippedSubviews={false}
        showsVerticalScrollIndicator={false}
        onScroll={handleTopBlurScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 40 + floatingTabBarInset, paddingTop: 20 + topInset}}
      />
      {blurElement}
    </View>
  );
};
export default SettingsPage;
