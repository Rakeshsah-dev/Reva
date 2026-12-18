import React from 'react';
import renderer, {act} from 'react-test-renderer';
import Home from '../src/screens/home/Home';

jest.mock('@react-navigation/native', () => ({useIsFocused: () => true, useFocusEffect: jest.fn()}));
jest.mock('../src/lib/zustand/contentStore', () => ({__esModule: true, default: (select: any) => select({provider: {value: 'test'}, installedProviders: [{}]})}));
jest.mock('../src/lib/zustand/herostore', () => ({__esModule: true, default: (select: any) => select({setHeroes: jest.fn()})}));
jest.mock('../src/lib/zustand/navigationPreferencesStore', () => ({__esModule: true, default: (select: any) => select({showContinueWatching: false})}));
jest.mock('../src/lib/hooks/useHomePageData', () => ({useHomePageData: () => ({data: [], catalog: [], isLoading: false}), getRandomHeroPosts: () => [], clearHeroCache: jest.fn()}));
jest.mock('../src/lib/hooks/useStagedHomeRows', () => ({useStagedHomeRows: (rows: any) => ({rows})}));
jest.mock('../src/lib/storage', () => ({mainStorage: {getBool: () => false}}));
jest.mock('../src/lib/sync/syncService', () => ({syncFromSharedFolder: jest.fn()}));
jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({})}));
jest.mock('../src/lib/tv/constants', () => ({isTV: false}));
jest.mock('react-native-drawer-layout', () => ({Drawer: 'Drawer'}));
jest.mock('react-native-gesture-handler', () => ({GestureHandlerRootView: require('react-native').View}));
jest.mock('@shopify/flash-list', () => ({FlashList: (props: any) => require('react').createElement('List', props, props.ListHeaderComponent)}));
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('../src/components/ui/GlassReflection', () => 'Reflection');
jest.mock('../src/components/ui/SoftTopBlur', () => 'Blur');
jest.mock('../src/components/HomeProviderSearch', () => 'Search');
jest.mock('../src/theme/ThemeBackdropContext', () => ({useThemeBackdrop: () => 'Backdrop'}));
jest.mock('react-native-safe-area-context', () => ({useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0})}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true, default: {View: 'AnimatedView'},
  useSharedValue: (value: number) => ({value}), useAnimatedStyle: (factory: () => unknown) => factory(),
}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('../src/components/Hero', () => 'Hero');
jest.mock('../src/components/Slider', () => 'Slider');
jest.mock('../src/components/ProviderDrawer', () => 'ProviderDrawer');
jest.mock('../src/components/ContinueWatching', () => 'ContinueWatching');
jest.mock('../src/components/ui/StatusBarScrim', () => 'Scrim');
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/Touturial', () => 'Tutorial');
jest.mock('../src/components/ErrorBoundary', () => ({QueryErrorBoundary: ({children}: any) => children}));
jest.mock('expo-status-bar', () => ({StatusBar: 'StatusBar'}));

it('keeps hero controls paused through closing and enables reopening after completion', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<Home {...({} as any)} />);});
  const hero = () => tree.root.findByType('Hero');
  const drawer = () => tree.root.findByType('Drawer');
  act(() => hero().props.onOpenDrawer());
  expect(drawer().props.open).toBe(true);
  expect(hero().props.isDrawerOpen).toBe(true);
  act(() => drawer().props.onClose());
  // Native close clears the open flag immediately, but hero controls stay
  // paused while the drawer finishes its animation.
  expect(drawer().props.open).toBe(false);
  expect(hero().props.isDrawerOpen).toBe(true);
  act(() => drawer().props.onTransitionEnd(true));
  expect(hero().props.isDrawerOpen).toBe(false);
  expect(drawer().props.open).toBe(false);
  act(() => hero().props.onOpenDrawer());
  expect(drawer().props.open).toBe(true);
  act(() => tree.unmount());
});

it('opens Reels from the Android Home header without replacing Search', () => {
  const navigate = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<Home {...({navigation: {navigate}} as any)} />);});
  act(() => tree.root.findAllByProps({accessibilityLabel: 'Open Reels'})[0].props.onPress());
  expect(navigate).toHaveBeenCalledWith('Reels');
  expect(tree.root.findAllByProps({accessibilityLabel: 'Search content'}).length).toBeGreaterThan(0);
  act(() => tree.unmount());
});
