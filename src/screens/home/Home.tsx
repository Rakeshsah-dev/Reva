import {tvScrollAnimationEnabled} from '../../lib/tv/performance';
import {useStagedHomeRows} from '../../lib/hooks/useStagedHomeRows';
import {scheduleWhenIdle} from '../../lib/performance/idleWork';
import {type ProviderExtension} from '../../lib/storage/extensionStorage';
import {
  beginUIInteraction,
  endUIInteraction,
} from '../../lib/performance/idleWork';
import {
  ActivityIndicator,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {FlashList} from '@shopify/flash-list';
import Slider from '../../components/Slider';
import RevaHomeHeader from '../../components/RevaHomeHeader';
import {useBrowsingProvider, useHomeInstalledProviders} from '../../lib/hooks/useVisibleProviders';
import useTitlePreviewStore from '../../lib/zustand/titlePreviewStore';
import {effectiveProviderFilters} from '../../lib/feed/feedTypes';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import SoftTopBlur from '../../components/ui/SoftTopBlur';
import Animated, {useAnimatedStyle, useSharedValue, withTiming} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import HomeProviderSearch from '../../components/HomeProviderSearch';
import HeroOptimized, {HeroTopButton} from '../../components/Hero';
import {cinemaHeroHeight} from '../../lib/immersiveHeroArtwork';
import useContentStore from '../../lib/zustand/contentStore';
import {syncFromSharedFolder, syncFromSharedFolderIfDue} from '../../lib/sync/syncService';
import {
  useHomePageData,
  getRandomHeroPosts,
  clearHeroCache,
} from '../../lib/hooks/useHomePageData';
import type {HomePageData} from '../../lib/getHomepagedata';
import ProviderDrawer from '../../components/ProviderDrawer';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {HomeStackParamList, RootStackParamList} from '../../App';
import {Drawer} from 'react-native-drawer-layout';
import {Post, type Catalog} from '../../lib/providers/types';
import type {FeedCatalog, FeedCatalogFilters} from '../../lib/feed/feedTypes';
import {mainStorage} from '../../lib/storage';
import CatalogEditorModal from '../../components/feed/CatalogEditorModal';
import Tutorial from '../../components/Touturial';
import {QueryErrorBoundary} from '../../components/ErrorBoundary';
import FocusedStatusBar from '../../components/ui/FocusedStatusBar';
import AppText from '../../components/ui/Text';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {useAmbientBackdrop, useThemeBackdrop} from '../../theme/ThemeBackdropContext';
import {isLightHex, mixHex} from '../../theme/seeds';
import useCopperHeroStore from '../../lib/zustand/copperHeroStore';
import CopperProviderWheel from './components/CopperProviderWheel';
import ContinueWatching from '../../components/ContinueWatching';
import StatusBarScrim from '../../components/ui/StatusBarScrim';
import {isTV} from '../../lib/tv/constants';
import {TVFocusGuide} from '../../components/tv/TVFocusGuide';
import useNavigationPreferencesStore from '../../lib/zustand/navigationPreferencesStore';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';

type Props = NativeStackScreenProps<HomeStackParamList, 'Home'>;

type HomeRow = {
  key: string;
  isLoading: boolean;
  title: string;
  filter: string;
  posts: Post[];
  error?: string;
  deferPosts?: boolean;
};

const EMPTY_POSTS: Post[] = [];
const EMPTY_HOME_DATA: HomePageData[] = [];

const homeRowKey = (row: HomeRow) => row.key;

// TV already uses its own provider modal. Avoid mounting the gesture drawer
// and its animated scrim behind every frame of the catalog.
const HomeDrawer = isTV
  ? ({children}: React.ComponentProps<typeof Drawer>) => <>{children}</>
  : Drawer;

const homeRowType = (row: HomeRow) =>
  row.isLoading ? 'loading' : 'catalog';

// TV focus can only move to rows that are mounted. Keep about two rows ahead
// ready so fast D-pad presses do not run past the rendered content.
const HOME_DRAW_DISTANCE = isTV ? 420 : 250;

const Home = ({navigation}: Props) => {
  const holdPreviewActive = useTitlePreviewStore(state => state.activePreview?.dismissOnRelease === true);
  const colors = useM3Colors();
  const ThemeBackdrop = useThemeBackdrop();
  const ambientBackdrop = useAmbientBackdrop();
  const lightSurface = isLightHex(colors?.background);
  const accent = useCopperHeroStore(state => state.accent);
  const setAccent = useCopperHeroStore(state => state.setAccent);
  const homeTone = mixHex(accent, colors.background || '#121517', lightSurface ? 0.93 : 0.86);
  const pageTint = useSharedValue(homeTone);
  useEffect(() => {
    pageTint.set(withTiming(homeTone, {duration: 330}));
  }, [homeTone, pageTint]);
  const heroTintStyle = useAnimatedStyle(() => ({backgroundColor: pageTint.get()}));
  const pinned = Platform.OS === 'ios' && !isTV;
  const revaMobile = Platform.OS === 'android' && !isTV;
  const {top} = useSafeAreaInsets();
  const {height: viewportHeight} = useWindowDimensions();
  const heroVisibilityLimit = cinemaHeroHeight(revaMobile, viewportHeight) + (revaMobile ? top + 64 : 0);
  const [searchOpen, setSearchOpen] = useState(false);
  const showMenu = useNavigationPreferencesStore(state => state.showHamburgerMenu ?? true);
  const underlap = useSharedValue(0);
  const overscrollPull = useSharedValue(0);
  const blurStyle = useAnimatedStyle(() => ({opacity: underlap.value}));
  const controlStyle = useAnimatedStyle(() => ({transform: [{translateY: underlap.value * 4}]}));
  const overscrollBackdropStyle = useAnimatedStyle(() => ({
    height: overscrollPull.value > 0 ? overscrollPull.value + 44 : 0,
    opacity: overscrollPull.value > 0 ? 1 : 0,
  }));
  const floatingTabBarInset = useFloatingTabBarInset();
  const isFocused = useIsFocused();
  const [statusBarScrimVisible, setStatusBarScrimVisible] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  // Keep Home controls/hero paused until the closing slide completes.
  const [drawerSceneActive, setDrawerSceneActive] = useState(false);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [pullSpinnerVisible, setPullSpinnerVisible] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [isAtTop, setIsAtTop] = useState(true);
  const [heroVisible, setHeroVisible] = useState(true);
  const showContinueWatching = useNavigationPreferencesStore(
    state => state.showContinueWatching,
  );

  const disableDrawer = useNavigationPreferencesStore(
    state => Boolean(state.disableDrawer),
  );

  const provider = useBrowsingProvider();
  const openProviderWheel = useCallback(() => {
    setWheelOpen(true);
  }, []);
  const closeProviderWheel = useCallback(() => setWheelOpen(false), []);
  const useWheelProvider = useCallback((item: ProviderExtension) => {
    useContentStore.getState().setProvider(item);
  }, []);
  const manageProviders = useCallback(() => {
    setWheelOpen(false);
    navigation.getParent()?.getParent<NativeStackScreenProps<RootStackParamList>['navigation']>()?.navigate(
      'TabStack', {screen: 'SettingsStack', params: {screen: 'Extensions'}},
    );
  }, [navigation]);
  const pendingProvider = React.useRef<ProviderExtension | null>(null);
  const pendingSwitchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitPendingProvider = useCallback(() => {
    if (pendingSwitchTimerRef.current) {
      clearTimeout(pendingSwitchTimerRef.current);
      pendingSwitchTimerRef.current = null;
    }
    if (pendingProvider.current) {
      const selected = pendingProvider.current;
      pendingProvider.current = null;
      useContentStore.getState().setProvider(selected);
    }
  }, []);
  const selectProvider = useCallback(
    (item: ProviderExtension) => {
      pendingProvider.current = item;
      setIsDrawerOpen(false);
      if (pendingSwitchTimerRef.current) {
        clearTimeout(pendingSwitchTimerRef.current);
      }
      // Fallback in case onTransitionEnd does not fire after closing on iOS.
      pendingSwitchTimerRef.current = setTimeout(() => {
        endUIInteraction('home-drawer');
        setDrawerSceneActive(false);
        commitPendingProvider();
      }, 380);
    },
    [commitPendingProvider],
  );
  const finishDrawerTransition = useCallback(
    (closing: boolean) => {
      endUIInteraction('home-drawer');
      if (closing) {
        setIsDrawerOpen(false);
        setDrawerSceneActive(false);
        commitPendingProvider();
      }
    },
    [commitPendingProvider],
  );
  const installedProviders = useHomeInstalledProviders();
  const hasInstalledProviders = useContentStore(state =>
    state.installedProviders.length > 0,
  );
  const homeFiltersStorageKey = provider.value
    ? `home-catalog-filters:${provider.source?.author || ''}:${provider.source?.url || ''}:${provider.value}`
    : '';
  const [rowFiltersByProvider, setRowFiltersByProvider] = useState<
    Record<string, Record<string, FeedCatalogFilters>>
  >({});
  const [editingRowCatalog, setEditingRowCatalog] = useState<FeedCatalog>();
  const rowFilters = useMemo(() => {
    if (!homeFiltersStorageKey) return undefined;
    if (rowFiltersByProvider[homeFiltersStorageKey]) {
      return rowFiltersByProvider[homeFiltersStorageKey];
    }
    const stored = mainStorage.getObject?.<Record<string, FeedCatalogFilters>>(
      homeFiltersStorageKey,
    );
    return stored && typeof stored === 'object' ? stored : undefined;
  }, [homeFiltersStorageKey, rowFiltersByProvider]);

  // React Query for home page data with better error handling
  const {
    data: homeData = EMPTY_HOME_DATA,
    isLoading,
    catalog: skeletonCatalog,
    error,
    refetch,
    // isStale,
  } = useHomePageData({
    provider,
    rowFilters,
    enabled: !!(installedProviders?.length && provider?.value),
  });

  useEffect(
    () => () => {
      if (pendingSwitchTimerRef.current) {
        clearTimeout(pendingSwitchTimerRef.current);
        pendingSwitchTimerRef.current = null;
      }
      [
        'home-scroll',
        'home-momentum',
        'home-drawer',
        'home-drawer-gesture',
      ].forEach(endUIInteraction);
    },
    [],
  );

  // Memoized scroll handler
  const handleScroll = useCallback((event: any) => {
    const offsetY = event.nativeEvent?.contentOffset?.y ?? 0;
    if (isTV) {
      setHeroVisible(offsetY < 410);
      return;
    }
    if (pinned) {
      underlap.value = Math.max(0, Math.min(offsetY / 48, 1));
      overscrollPull.value = offsetY < 0 ? Math.min(-offsetY, 260) : 0;
      setPullSpinnerVisible(offsetY < -28);
    }
    setStatusBarScrimVisible(offsetY > 12);
    setIsAtTop(offsetY <= 0);
    setHeroVisible(offsetY < heroVisibilityLimit);
  }, [pinned, underlap, overscrollPull, heroVisibilityLimit]);

  // Heroes are kept per provider, so a refetch does not pick new ones.
  const heroPosts = useMemo(() => {
    void refreshCount;
    return getRandomHeroPosts(homeData, provider?.value);
  }, [homeData, provider?.value, refreshCount]);

  React.useEffect(() => {
    if (!heroPosts.length) setAccent();
  }, [heroPosts, setAccent]);

  useFocusEffect(
    useCallback(() => {
      const cancel = scheduleWhenIdle(
        () => (syncFromSharedFolderIfDue ?? syncFromSharedFolder)(),
        1500,
      );
      return () => {cancel(); closeProviderWheel();};
    }, [closeProviderWheel]),
  );

  // Optimized refresh handler
  // Promise chain instead of try/finally: React Compiler skips any component
  // that contains a finally clause.
  const handleRefresh = useCallback(() => {
    setManualRefreshing(true);
    const refresh = async () => {
      // Clear hero cache to get a new random hero on refresh
      clearHeroCache(provider?.value);
      setRefreshCount(count => count + 1);
      await Promise.race([
        Promise.allSettled([
          refetch(),
          syncFromSharedFolder().catch(e =>
            console.warn('[VegaSync] Home refresh sync failed:', e),
          ),
        ]),
        new Promise(resolve => setTimeout(resolve, 10000)),
      ]);
    };
    return refresh()
      .catch(refreshError => {
        console.error('Error refreshing home data:', refreshError);
      })
      .then(() => {
        setTimeout(() => {
          setManualRefreshing(false);
        }, 50);
      });
  }, [refetch, provider.value]);

  // Rows of the vertical list. The list mounts only the rows near the screen,
  // so opening Home no longer builds every catalog row and its posters at once.
  const rows = useMemo<HomeRow[]>(
    () =>
      isLoading
        ? skeletonCatalog.map((item, index) => ({
            key: JSON.stringify([
              provider.source?.author,
              provider.value,
              item.filter,
              index,
            ]),
            isLoading: true,
            title: item.title,
            filter: item.filter,
            posts: EMPTY_POSTS,
          }))
        : homeData.map((item, index) => ({
            key: JSON.stringify([
              provider.source?.author,
              provider.value,
              item.filter,
              index,
            ]),
            isLoading: !!item.isLoading,
            title: item.title,
            filter: item.filter,
            posts: item.Posts,
            error: item.error,
          })),
    [
      isLoading,
      skeletonCatalog,
      homeData,
      provider.value,
      provider.source?.author,
    ],
  );

  const staged = useStagedHomeRows(rows, JSON.stringify([
    provider.source?.author, provider.source?.url, provider.value, provider.version,
  ]), true, isFocused);
  const providerValue = provider?.value;
  const catalogByFilter = useMemo(() => {
    const map = new Map<string, Catalog>();
    for (const entry of skeletonCatalog) {
      map.set(entry.filter, entry);
    }
    return map;
  }, [skeletonCatalog]);
  const openRowFilter = useCallback(
    (entry: Catalog) => {
      if (!providerValue) return;
      setEditingRowCatalog({
        id: `home:${providerValue}:${entry.filter}`,
        name: entry.title,
        service: 'provider',
        source: {
          kind: 'provider-catalog',
          providerValue,
          providerName: provider.display_name || providerValue,
          providerIcon: provider.icon || undefined,
          filter: entry.filter,
          categoryType: 'catalog',
          hero: entry.hero,
          filterConfig: entry.filters,
          customFilters: entry.customFilters,
        },
        filters: rowFilters?.[entry.filter],
        createdAt: 0,
        updatedAt: 0,
      });
    },
    [provider.display_name, provider.icon, providerValue, rowFilters],
  );
  const renderRow = useCallback(
    ({item}: {item: HomeRow}) => {
      const definition = catalogByFilter.get(item.filter);
      const hasConfigurableFilters = Boolean(
        definition &&
          (definition.filters || (definition.customFilters?.length ?? 0) > 0),
      );
      const activeFilters = rowFilters?.[item.filter];
      return (
        <Slider
          isLoading={item.isLoading}
          title={item.title}
          posts={item.posts}
          filter={item.filter}
          providerValue={providerValue}
          scrollKey={item.key}
          error={item.error}
          deferPosts={item.deferPosts}
          enableHoldPreview
          copperHome
          postsAreUnique
          filters={effectiveProviderFilters(definition?.customFilters, activeFilters)}
          hasActiveFilters={Boolean(
            activeFilters && Object.keys(activeFilters).length > 0,
          )}
          onPressFilter={
            hasConfigurableFilters && definition
              ? () => openRowFilter(definition)
              : undefined
          }
        />
      );
    },
    [catalogByFilter, openRowFilter, providerValue, rowFilters],
  );

  const openDrawer = useCallback(() => {
    setDrawerSceneActive(true);
    setIsDrawerOpen(true);
  }, []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const acknowledgeNativeClose = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);
  const startDrawerTransition = useCallback(() => beginUIInteraction('home-drawer'), []);
  const startDrawerGesture = useCallback(() => beginUIInteraction('home-drawer-gesture'), []);
  const endDrawerGesture = useCallback(() => endUIInteraction('home-drawer-gesture'), []);

  // Memoized error message - only show if there is no cached data and an error occurred
  const errorComponent = useMemo(() => {
    if (homeData.length > 0 || isLoading || !error) {
      return null;
    }

    return (
      <View className="m-4 min-h-64 flex-1 items-center justify-center rounded-3xl bg-m3-error-container p-4">
        <AppText
          role="titleMediumEmphasized"
          className="text-center text-m3-on-error-container">
          {error?.message || 'Failed to load content'}
        </AppText>
        <AppText
          role="bodyMedium"
          className="mt-1 text-center text-m3-on-error-container">
          Pull to refresh and try again
        </AppText>
      </View>
    );
  }, [error, isLoading, homeData.length]);

  const renderDrawerContent = useCallback(
    () =>
      !isTV ? (
        <ProviderDrawer
          isOpen={isDrawerOpen}
          onSelectProvider={selectProvider}
          onClose={closeDrawer}
        />
      ) : null,
    [closeDrawer, isDrawerOpen, selectProvider],
  );

  const refreshControl = useMemo(
    () => (
      <RefreshControl
        colors={[colors.primary]}
        tintColor={pinned ? 'transparent' : colors.primary}
        progressBackgroundColor={colors.surfaceContainer}
        progressViewOffset={Platform.OS === 'android' ? top : 0}
        refreshing={manualRefreshing}
        onRefresh={handleRefresh}
        enabled={isAtTop || manualRefreshing}
      />
    ),
    [
      colors.primary,
      colors.surfaceContainer,
      handleRefresh,
      isAtTop,
      manualRefreshing,
      pinned,
      top,
    ],
  );

  const listHeader = useMemo(
    () => (
      <>
        {revaMobile && (
          <View style={{paddingTop: top}}>
            <RevaHomeHeader provider={provider.display_name}
              onMenu={showMenu ? openProviderWheel : undefined}
              onSearch={() => setSearchOpen(true)} />
          </View>
        )}
        <HeroOptimized
          posts={heroPosts}
          externalControls={pinned || revaMobile}
          isDrawerOpen={wheelOpen || drawerSceneActive}
          isVisible={heroVisible && !searchOpen}
          onOpenDrawer={openProviderWheel}
        />
        {showContinueWatching && <ContinueWatching copperHome />}
      </>
    ),
    [
      drawerSceneActive,
      heroVisible,
      wheelOpen,
      openProviderWheel,
      pinned,
      revaMobile,
      top,
      provider.display_name,
      showMenu,
      disableDrawer,
      heroPosts,
      searchOpen,
      showContinueWatching,
    ],
  );

  const listFooter = useMemo(
    () => (
      <View className="pb-8">
        {errorComponent}
        <View className="h-8" />
      </View>
    ),
    [errorComponent],
  );

  const topIconColor = lightSurface && !isAtTop ? colors.onBackground : '#fff';

  // Early return for no providers
  if (
    !installedProviders ||
    installedProviders.length === 0 ||
    !provider?.value
  ) {
    return (
      <View className="flex-1 bg-m3-background">
        <ThemeBackdrop />
        <FocusedStatusBar style={lightSurface ? 'dark' : 'light'} />
        <ScrollView contentContainerStyle={{flexGrow: 1, paddingTop: isTV ? 12 : 32, paddingBottom: isTV ? 0 : floatingTabBarInset}}>
          {revaMobile && <RevaHomeHeader />}
          {showContinueWatching && <ContinueWatching localOnly copperHome />}
          <View style={{flex: 1, minHeight: 400}}>
            {hasInstalledProviders && installedProviders.length === 0 ? (
              <AppText role="bodyLarge" style={{padding: 20, color: colors.onSurfaceVariant}}>
                No visible provider offers a browsable catalogue. Check your provider selection or visibility in Preferences.
              </AppText>
            ) : <Tutorial />}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <QueryErrorBoundary>
      <View style={{flex: 1}}>
        <View className="flex-1 bg-m3-background">
          <ThemeBackdrop />
          {!ambientBackdrop && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {opacity: lightSurface ? 0.55 : 0.89}, heroTintStyle]} />}
          <HomeDrawer
            open={!isTV && isDrawerOpen}
            onOpen={openDrawer}
            onClose={acknowledgeNativeClose}
            onTransitionStart={startDrawerTransition}
            onTransitionEnd={finishDrawerTransition}
            onGestureStart={startDrawerGesture}
            onGestureEnd={endDrawerGesture}
            onGestureCancel={endDrawerGesture}
            drawerPosition="left"
            drawerType="front"
            drawerStyle={{width: revaMobile ? 280 : 200, backgroundColor: 'transparent', ...(pinned ? {borderTopRightRadius: 14, borderBottomRightRadius: 14, overflow: 'hidden' as const} : {})}}
            swipeEdgeWidth={disableDrawer || wheelOpen ? 0 : 18}
            swipeEnabled={!disableDrawer && !isTV && !wheelOpen}
            renderDrawerContent={renderDrawerContent}>
            <FocusedStatusBar style={lightSurface && (revaMobile || statusBarScrimVisible) ? 'dark' : 'light'} />

            {pinned && (
              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    overflow: 'hidden',
                    backgroundColor: colors.surfaceContainerLow,
                  },
                  overscrollBackdropStyle,
                ]}>
                {heroPosts[0]?.image ? (
                  <Image
                    source={{uri: heroPosts[0].image}}
                    resizeMode="cover"
                    blurRadius={24}
                    style={[StyleSheet.absoluteFill, {opacity: 0.65}]}
                  />
                ) : null}
                <LinearGradient
                  colors={['rgba(0,0,0,0.35)', colors.surfaceContainerLow]}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            )}

            <TVFocusGuide
              trapFocusUp={true}
              trapFocusDown={true}
              trapFocusRight={true}
              style={{flex: 1}}>
            <FlashList
              scrollAnimationEnabled={tvScrollAnimationEnabled}
              contentInsetAdjustmentBehavior="never"
              scrollEnabled={!holdPreviewActive}
              data={staged.rows}
              onViewableItemsChanged={staged.onViewableItemsChanged}
              renderItem={renderRow}
              keyExtractor={homeRowKey}
              getItemType={homeRowType}
              drawDistance={HOME_DRAW_DISTANCE}
              maxItemsInRecyclePool={isTV ? 2 : 4}
              onScrollBeginDrag={() => beginUIInteraction('home-scroll')}
              onScrollEndDrag={() => endUIInteraction('home-scroll')}
              onMomentumScrollBegin={() => beginUIInteraction('home-momentum')}
              onMomentumScrollEnd={() => endUIInteraction('home-momentum')}
              onScroll={handleScroll}
              scrollEventThrottle={isTV ? 100 : 16}
              showsVerticalScrollIndicator={false}
              style={{backgroundColor: 'transparent'}}
              contentContainerStyle={{paddingBottom: isTV ? 120 : 32 + floatingTabBarInset}}
              refreshControl={isTV ? undefined : refreshControl}
              ListHeaderComponent={listHeader}
              ListFooterComponent={listFooter}
            />
            </TVFocusGuide>
            {revaMobile && (<HomeProviderSearch searchActive={searchOpen} setSearchActive={setSearchOpen} />)}
            {pinned && (
              <View pointerEvents="box-none" style={{position: 'absolute', top: 0, left: 0, right: 0, paddingTop: top + 6, paddingBottom: 10}}>
                {statusBarScrimVisible && (
                  <Animated.View pointerEvents="none" style={[{position: 'absolute', top: 0, left: 0, right: 0}, blurStyle]}>
                    <SoftTopBlur solidHeight={top + 36} featherHeight={34} />
                  </Animated.View>
                )}
                <Animated.View pointerEvents="box-none" style={[{marginHorizontal: 16, flexDirection: 'row', justifyContent: showMenu ? 'space-between' : 'flex-end'}, controlStyle]}>
                  {showMenu && <HeroTopButton icon="menu" iconColor={topIconColor} label="Switch provider" onPress={openProviderWheel} />}
                  <HeroTopButton icon="magnify" iconColor={topIconColor} label={`Search in ${provider.display_name}`} onPress={() => setSearchOpen(true)} />
                </Animated.View>
                {(manualRefreshing || pullSpinnerVisible) && (
                  <View
                    pointerEvents="none"
                    style={{
                      alignItems: 'center',
                      marginTop: 6,
                    }}>
                    <View
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceContainer,
                        borderWidth: 1,
                        borderColor: colors.outlineVariant,
                      }}>
                      <ActivityIndicator size="small" color={colors.primary} />
                    </View>
                  </View>
                )}
                <HomeProviderSearch searchActive={searchOpen} setSearchActive={setSearchOpen} />
              </View>
            )}
          </HomeDrawer>

          {wheelOpen ? (
            <CopperProviderWheel providers={installedProviders} active={provider}
              onSelect={useWheelProvider} onClose={closeProviderWheel} onManage={manageProviders}
              onReorder={!isTV ? () => {closeProviderWheel(); openDrawer();} : undefined} />
          ) : null}
        </View>
        {Platform.OS !== 'ios' && !isTV && <StatusBarScrim visible={statusBarScrimVisible} />}
        <CatalogEditorModal
          visible={Boolean(editingRowCatalog)}
          editingCatalog={editingRowCatalog}
          onClose={() => setEditingRowCatalog(undefined)}
          onSaveNew={() => {}}
          onSaveEdit={(_catalogId, patch) => {
            if (!editingRowCatalog || !homeFiltersStorageKey) return;
            const filterKey =
              editingRowCatalog.source.kind === 'provider-catalog'
                ? editingRowCatalog.source.filter
                : undefined;
            if (filterKey === undefined) return;
            const next: Record<string, FeedCatalogFilters> = {
              ...(rowFilters ?? {}),
            };
            if (patch.filters && Object.keys(patch.filters).length > 0) {
              next[filterKey] = patch.filters;
            } else {
              delete next[filterKey];
            }
            mainStorage.setObject(homeFiltersStorageKey, next);
            setRowFiltersByProvider(prev => ({
              ...prev,
              [homeFiltersStorageKey]: next,
            }));
          }}
        />
      </View>
    </QueryErrorBoundary>
  );
};

export default React.memo(Home);
