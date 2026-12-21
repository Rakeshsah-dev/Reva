import {normalizeContentTags} from '../lib/contentTags';
import {fitArtworkSize} from '../lib/artworkLayout';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {settingsStorage} from '../lib/storage';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  useWindowDimensions,
  AppState,
  Image,
  Platform,
  Pressable,
  View,
  findNodeHandle,
} from 'react-native';
import {extractImageAccent} from '../lib/imageAccent';
import LinearGradient from 'react-native-linear-gradient';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {HomeStackParamList} from '../App';
import {
  useArtworkShape,
  useHeroMetadata,
  useHeroRotation,
} from '../lib/hooks/useHomePageData';
import {useBrowsingProvider} from '../lib/hooks/useVisibleProviders';
import useHeroStore from '../lib/zustand/herostore';
import useCopperHeroStore, {COPPER_HERO_ACCENT} from '../lib/zustand/copperHeroStore';
import useWatchListStore, {type WatchList} from '../lib/zustand/watchListStore';
import useNavigationPreferencesStore from '../lib/zustand/navigationPreferencesStore';
import LibraryCollectionDialog from './library/LibraryCollectionDialog';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex, mixHex} from '../theme/seeds';


import AppText from './ui/Text';
import {isTV} from '../lib/tv';
import {TVFocusable, TVFocusGuide} from './tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';
import {useTVRemote} from '../lib/tv/useTVRemote';

import HomeProviderSearch from './HomeProviderSearch';

interface HeroProps {
  externalControls?: boolean;
  isDrawerOpen: boolean;
  isVisible?: boolean;
  onOpenDrawer: () => void;
}

const IVORY = '#F4E8D9';

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16) || 0;
  const g = Number.parseInt(full.slice(2, 4), 16) || 0;
  const b = Number.parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getReadableContentColor = (background: string) => {
  const rgb = [1, 3, 5].map(offset => parseInt(background.slice(offset, offset + 2), 16) / 255);
  const [r, g, b] = rgb.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  // The black/white boundary is the point of equal WCAG contrast ratios.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#080808' : '#FFFFFF';
};

const HERO_HEIGHT = 410;
const MIN_POSTER_HEIGHT = 110;

const useAppActive = () => {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return active;
};

export const HeroTopButton = React.forwardRef<
  View,
  {
    disabled?: boolean;
    filled?: boolean;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    iconColor: string;
    label: string;
    onPress: () => void;
    nextFocusDown?: number | null;
    nextFocusLeft?: number | null;
    nextFocusRight?: number | null;
    nextFocusUp?: number | null;
    hasTVPreferredFocus?: boolean;
    onLayout?: (event: any) => void;
  }
>(
  (
    {
      disabled = false,
      filled = false,
      icon,
      iconColor,
      label,
      onPress,
      nextFocusDown,
      nextFocusLeft,
      nextFocusRight,
      nextFocusUp,
      hasTVPreferredFocus,
      onLayout,
    },
    ref,
  ) => {
    const focusBorderColor = useTVFocusBorderColor();

    if (isTV) {
      return (
        <TVFocusable
          ref={ref}
          onLayout={onLayout}
          accessibilityLabel={label}
          accessibilityRole="button"
          disabled={disabled}
          hasTVPreferredFocus={hasTVPreferredFocus}
          nextFocusDown={nextFocusDown}
          nextFocusLeft={nextFocusLeft}
          nextFocusRight={nextFocusRight}
          nextFocusUp={nextFocusUp}
          onPress={onPress}
          borderRadius={24}
          focusScale={1.18}
          focusBorderColor={focusBorderColor}
          style={{
            alignItems: 'center',
            backgroundColor: filled ? '#282828' : 'rgba(0, 0, 0, 0.45)',
            borderColor: filled ? '#404040' : 'rgba(255, 255, 255, 0.15)',
            borderRadius: 24,
            borderWidth: 1,
            height: 48,
            justifyContent: 'center',
            opacity: disabled ? 0 : 1,
            width: 48,
          }}>
          {({focused}) => (
            <MaterialCommunityIcons
              name={icon}
              size={28}
              color={filled ? '#FFFFFF' : focused ? '#FFFFFF' : iconColor}
            />
          )}
        </TVFocusable>
      );
    }

    return (
      <Pressable
        ref={ref as any}
        onLayout={onLayout}
        accessibilityLabel={label}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        android_ripple={{color: filled ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.18)', borderless: false}}
        style={{
          backgroundColor: filled ? '#282828' : undefined,
          borderRadius: filled ? 24 : undefined,
          borderColor: filled ? '#404040' : undefined,
          borderWidth: filled ? 1 : 0,
          alignItems: 'center',
          height: 48,
          justifyContent: 'center',
          opacity: disabled ? 0 : 1,
          overflow: 'hidden',
          width: 48,
        }}>
        <MaterialCommunityIcons
          name={icon}
          size={filled ? 26 : 30}
          color={filled ? '#FFFFFF' : iconColor}
        />
      </Pressable>
    );
  },
);

const Hero = memo(
  ({isDrawerOpen, isVisible = true, externalControls = false, onOpenDrawer}: HeroProps) => {
    const colors = useM3Colors();
    const insets = useSafeAreaInsets();
    const [logoFailed, setLogoFailed] = useState(false);
    const [searchActive, setSearchActive] = useState(false);
    const [libraryItem, setLibraryItem] = useState<WatchList | null>(null);
    const searchButtonColor = useCopperHeroStore(state => state.accent);
    const setAccent = useCopperHeroStore(state => state.setAccent);
    const heroActionsFocused = useRef(false);
    const [loadedImageUri, setLoadedImageUri] = useState('');
    const [failedImageUri, setFailedImageUri] = useState('');
    const hamburgerRef = useRef<View>(null);
    const searchRef = useRef<View>(null);
    const watchNowRef = useRef<View>(null);

    const [hamburgerNode, setHamburgerNode] = useState<number | null>(null);
    const [searchNode, setSearchNode] = useState<number | null>(null);
    const [watchNowNode, setWatchNowNode] = useState<number | null>(null);

    const updateHamburgerNode = useCallback(() => {
      if (!isTV) return;
      if (hamburgerRef.current) {
        const handle = findNodeHandle(hamburgerRef.current);
        if (handle) setHamburgerNode(handle);
      }
    }, []);

    const updateSearchNode = useCallback(() => {
      if (!isTV) return;
      if (searchRef.current) {
        const handle = findNodeHandle(searchRef.current);
        if (handle) setSearchNode(handle);
      }
    }, []);

    const updateWatchNowNode = useCallback(() => {
      if (!isTV) return;
      if (watchNowRef.current) {
        const handle = findNodeHandle(watchNowRef.current);
        if (handle) setWatchNowNode(handle);
      }
    }, []);

    useEffect(() => {
      if (!isTV) return;
      const t = setTimeout(() => {
        updateHamburgerNode();
        updateSearchNode();
        updateWatchNowNode();
      }, 150);
      return () => clearTimeout(t);
    }, [
      updateHamburgerNode,
      updateSearchNode,
      updateWatchNowNode,
      isDrawerOpen,
    ]);

    const provider = useBrowsingProvider();
    const heroes = useHeroStore(state => state.heroes);
    const isFocused = useIsFocused();
    const appActive = useAppActive();
    const {
      post: hero,
      activeIndex,
      readyLinks,
      step,
      jump,
    } = useHeroRotation(
      heroes,
      provider.value,
      searchActive || !!libraryItem || isDrawerOpen || !isVisible || !isFocused || !appActive,
    );
    useTVRemote(event => {
      if (event.eventKeyAction === 1) return;
      const actionFocused = heroActionsFocused.current || (!!watchNowNode && event.tag === watchNowNode);
      if (actionFocused && event.eventType === 'left') step(-1);
      if (actionFocused && event.eventType === 'right') step(1);
    }, isTV && isFocused && isVisible && !isDrawerOpen && !searchActive && !libraryItem && readyLinks.length > 1);
    const navigation =
      useNavigation<NativeStackNavigationProp<HomeStackParamList>>();

    // Horizontal swipe changes the hero. The artwork follows the finger a
    // little, then springs back while the next hero fades in.
    const dragX = useSharedValue(0);
    const canSwipe = !isTV && readyLinks.length > 1 && !isDrawerOpen && isVisible && isFocused && appActive && !searchActive && !libraryItem;
    const swipeGesture = useMemo(
      () =>
        Gesture.Pan()
          .enabled(canSwipe)
          .activeOffsetX([-15, 15])
          .failOffsetY([-12, 12])
          .onUpdate(event => {
            dragX.set(event.translationX * 0.35);
          })
          .onEnd(event => {
            const farEnough = Math.abs(event.translationX) > 60;
            const fastEnough = Math.abs(event.velocityX) > 600;
            if (farEnough || fastEnough) {
              const direction = farEnough ? event.translationX : event.velocityX;
              runOnJS(step)(direction < 0 ? 1 : -1);
            }
            dragX.set(withSpring(0, {damping: 20, stiffness: 220}));
          })
          .onFinalize(() => {
            if (dragX.get() !== 0) {
              dragX.set(withSpring(0, {damping: 20, stiffness: 220}));
            }
          }),
      [canSwipe, dragX, step],
    );
    const dragStyle = useAnimatedStyle(() => ({
      opacity: 1 - Math.min(Math.abs(dragX.get()) / 300, 0.35),
      transform: [{translateX: dragX.get()}],
    }));
    const {data: heroData} = useHeroMetadata(
      hero?.link || '',
      provider.value,
    );

    const showHeroLibraryButton = useNavigationPreferencesStore(
      state => state.showHeroLibraryButton,
    );
    const showHamburgerMenu = useNavigationPreferencesStore(
      state => state.showHamburgerMenu ?? true,
    );
    const disableDrawer = useNavigationPreferencesStore(
      state => Boolean(state.disableDrawer),
    );
    const showMenuButton = showHamburgerMenu && (isTV || !disableDrawer);
    const effectiveHamburgerNode = showMenuButton ? hamburgerNode : null;
    const topFocusNode = effectiveHamburgerNode ?? searchNode ?? undefined;
    const inLibrary = useWatchListStore(
      state =>
        showHeroLibraryButton && state.watchList.some(item => item.link === hero?.link),
    );

    const toggleLibrary = () => {
      if (!hero?.link || !provider.value) {
        return;
      }
      if (settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('effectTick', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
      const item = {
        title: heroData?.title || hero.title,
        poster: heroData?.poster || heroData?.image || hero.image || '',
        link: hero.link,
        provider: provider.value,
      };
      const {collections, removeItem, setItemCollections} =
        useWatchListStore.getState();
      if (collections.length !== 1) {
        setLibraryItem(item);
      } else if (inLibrary) {
        removeItem(item.link);
      } else {
        setItemCollections(item, [collections[0].id]);
      }
    };

    const imageSource = useMemo(
      () => ({
        uri:
          heroData?.background ||
          heroData?.image ||
          heroData?.poster ||
          hero?.image ||
          '',
      }),
      [hero?.image, heroData],
    );
    const imageUri = imageSource.uri;
    // Posters and small images are shown blurred instead of stretched sharp.
    // The image is drawn once its size is known, so it never jumps from sharp
    // to blurred.
    const {ready: artworkReady, posterLike, aspectRatio} = useArtworkShape(imageUri);
    const {width: viewportWidth, height: viewportHeight} = useWindowDimensions();
    // The title block waits for the same measurement, so it appears once at
    // its final size instead of shrinking when poster mode kicks in.
    const textReady = !imageUri || failedImageUri === imageUri || artworkReady;
    // The poster fills the space between the top buttons and the title block.
    // It is left out when that space is too small to show it well.
    const [contentHeight, setContentHeight] = useState(0);
    // Poster mode also uses a smaller logo and title to leave it more room.
    const revaCard =
      Platform.OS === 'android' && !isTV && externalControls;
    const heroHeight = revaCard ? Math.min(530, Math.max(380, viewportHeight * 0.55)) : HERO_HEIGHT;
    const posterTop = revaCard ? 14 : insets.top + 8;
    const posterBottom = (readyLinks.length > 1 ? 44 : 20) + contentHeight + 10;
    const posterSize = fitArtworkSize(aspectRatio ?? 2 / 3, (revaCard ? viewportWidth - 80 : viewportWidth - 48),
      Math.max(0, heroHeight - posterTop - posterBottom));
    const showPoster =
      posterLike &&
      failedImageUri !== imageUri &&
      contentHeight > 0 &&
      heroHeight - posterTop - posterBottom >= MIN_POSTER_HEIGHT;

    useEffect(() => {
      setLogoFailed(false);
    }, [heroData?.logo]);

    const updateSearchButtonColor = useCallback(
      () => setLoadedImageUri(imageUri || ''),
      [imageUri],
    );
    useEffect(() => {
      if (
        !isVisible ||
        isDrawerOpen ||
        !isFocused ||
        !appActive
      ) return;
      if (!imageUri || failedImageUri === imageUri) {
        setAccent();
        return;
      }
      if (loadedImageUri !== imageUri) return;
      let cancelled = false;
      extractImageAccent(imageUri, 'shared-image-accent-v3:' + imageUri).then(
        accent => {if (!cancelled) setAccent(accent);},
        () => {if (!cancelled) setAccent();},
      );
      return () => {
        cancelled = true;
      };
    }, [
      imageUri,
      loadedImageUri,
      isVisible,
      isDrawerOpen,
      isFocused,
      appActive,
      failedImageUri,
      setAccent,
    ]);
    const genres = useMemo(
      // Poster mode keeps genres to one short row to leave the poster room.
      () =>
        normalizeContentTags(heroData?.genre || heroData?.tags || []).slice(0, posterLike ? 2 : 3),
      [heroData, posterLike],
    );
    const openDetails = useCallback(() => {
      if (!hero?.link) {
        return;
      }
      navigation.navigate('Info', {
        link: hero.link,
        provider: provider.value,
        poster: heroData?.poster || heroData?.image || heroData?.background,
      });
    }, [hero, heroData, navigation, provider.value]);

    const isLight = isLightHex(colors.background);
    const fadeColor = mixHex(searchButtonColor, colors.background, isLight ? 0.93 : 0.86);
    const gradientColors = isLight
      ? [
          'rgba(0,0,0,0.22)',
          'rgba(0,0,0,0)',
          hexToRgba(fadeColor, 0),
          hexToRgba(fadeColor, 0.78),
          fadeColor,
        ]
      : [
          'rgba(0,0,0,0.2)',
          'rgba(0,0,0,0.08)',
          'rgba(0,0,0,0.72)',
          fadeColor,
        ];
    const gradientLocations = isLight
      ? [0, 0.24, 0.56, 0.82, 1]
      : [0, 0.28, 0.7, 1];
    const watchNowColor = searchButtonColor || COPPER_HERO_ACCENT;
    const editorial = revaCard || isTV;

    return (
      <GestureDetector gesture={swipeGesture}>
        <View
          style={{
            backgroundColor: fadeColor,
            height: heroHeight,
            overflow: 'hidden',
            marginHorizontal: 0,
          }}>
          <Animated.View style={[{position: 'absolute', inset: 0}, dragStyle]}>
            {!imageUri || failedImageUri === imageUri ? (
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surfaceContainer,
                }}
              />
            ) : !artworkReady ? null : (
              <Animated.View
                key={`hero-image-${imageUri}-${posterLike ? 'blur' : 'sharp'}`}
                entering={FadeIn.duration(350)}
                exiting={FadeOut.duration(200)}
                style={{position: 'absolute', inset: 0}}>
                <Image
                  source={imageSource}
                  onLoad={updateSearchButtonColor}
                  onError={() => {
                    setFailedImageUri(imageUri);
                  }}
                  resizeMode="cover"
                  resizeMethod="resize"
                  blurRadius={posterLike ? 20 : 0}
                  style={{
                    flex: 1,
                    opacity: posterLike ? 0.55 : 1,
                    width: '100%',
                  }}
                />
              </Animated.View>
            )}
          </Animated.View>

          <LinearGradient
            colors={gradientColors}
            locations={gradientLocations}
            style={{position: 'absolute', inset: 0}}
          />
          {canSwipe && heroes[(activeIndex + 1) % heroes.length]?.image ? (
            <View pointerEvents="none" style={{
              position: 'absolute', right: -2, top: 18, bottom: 69, width: 14,
              opacity: 0.65, borderWidth: 1, borderColor: watchNowColor, borderRadius: 7, overflow: 'hidden',
            }}>
              <Image source={{uri: heroes[(activeIndex + 1) % heroes.length].image}}
                resizeMode="cover" resizeMethod="resize" style={{width: '100%', height: '100%'}} />
            </View>
          ) : null}
          {showPoster ? (
            // The sharp poster sits over its blurred copy, between the top
            // buttons and the title block, never behind the text.
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  alignItems: 'center',
                  justifyContent: 'center',
                  bottom: posterBottom,
                  left: 0,
                  position: 'absolute',
                  right: 0,
                  top: posterTop,
                },
                dragStyle,
              ]}>
              <Animated.View
                key={`poster-${imageUri}`}
                entering={FadeIn.duration(450)}
                style={{
                  width: posterSize.width,
                  height: posterSize.height,
                  borderRadius: revaCard ? 22 : 12,
                  elevation: 12,
                  overflow: 'hidden',
                }}>
                <Image
                  source={imageSource}
                  resizeMode="contain"
                  resizeMethod="resize"
                  style={{height: '100%', width: '100%'}}
                />
              </Animated.View>
            </Animated.View>
          ) : null}

          {!externalControls && <TVFocusGuide
            trapFocusUp={true}
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: showMenuButton ? 'space-between' : 'flex-end',
              left: isTV ? 24 : 16,
              position: 'absolute',
              right: isTV ? 48 : 16,
              top: insets.top + (isTV ? 16 : 6),
              zIndex: 30,
            }}>
            {showMenuButton ? (
              <HeroTopButton
                ref={hamburgerRef}
                onLayout={updateHamburgerNode}
                icon="layers-outline"
                iconColor={searchButtonColor}
                label="Switch provider"
                disabled={isDrawerOpen}
                hasTVPreferredFocus={isTV && !isDrawerOpen}
                nextFocusRight={searchNode ?? undefined}
                nextFocusDown={watchNowNode ?? undefined}
                nextFocusUp={effectiveHamburgerNode ?? undefined}
                onPress={onOpenDrawer}
              />
            ) : null}
            <HeroTopButton
              ref={searchRef}
              onLayout={updateSearchNode}
              icon="magnify"
              iconColor={searchButtonColor}
              label={`Search in ${provider.display_name}`}
              hasTVPreferredFocus={isTV && !isDrawerOpen && !showMenuButton}
              nextFocusLeft={effectiveHamburgerNode ?? undefined}
              nextFocusRight={searchNode ?? undefined}
              nextFocusDown={watchNowNode ?? undefined}
              nextFocusUp={searchNode ?? undefined}
              onPress={() => setSearchActive(true)}
            />
          </TVFocusGuide>}

          <Animated.View
            entering={FadeInDown.duration(250)}
            onLayout={event => setContentHeight(event.nativeEvent.layout.height)}
            style={{
              alignItems: editorial ? 'flex-start' : 'center',
              bottom: readyLinks.length > 1 ? 44 : 20,
              left: isTV ? 28 : 19,
              position: 'absolute',
              right: 20,
            }}>
            {textReady && (heroData?.title || hero?.title) ? (
              <Animated.View key={hero?.link || 'empty'} entering={FadeIn.duration(260)}
                style={{alignItems: editorial ? 'flex-start' : 'center', width: '100%'}}>
                <AppText role="labelSmallEmphasized" style={{color: watchNowColor, letterSpacing: 3, marginBottom: 6}}>
                  FEATURED
                </AppText>
                {!editorial && heroData?.logo && !logoFailed ? (
                  <Image source={{uri: heroData.logo}} onError={() => setLogoFailed(true)}
                    resizeMode="contain" resizeMethod="resize" style={{height: 70, width: 260}} />
                ) : (
                  <AppText
                    numberOfLines={3}
                    role="headlineLargeEmphasized"
                    style={{
                      color: isLight ? colors.onBackground : IVORY,
                      fontSize: posterLike ? 27 : isTV ? 42 : 39,
                      fontWeight: '900',
                      letterSpacing: -0.75,
                      lineHeight: posterLike ? 33 : 44,
                      maxWidth: isTV ? '62%' : '93%',
                      textAlign: editorial ? 'left' : 'center',
                      textTransform: editorial ? 'uppercase' : 'none',
                    }}>
                    {heroData?.title || hero?.title}
                  </AppText>
                )}
                {genres.length ? (
                  <AppText role="labelMedium" numberOfLines={1} style={{color: isLight ? colors.onSurface : IVORY, marginTop: 6, opacity: 0.88}}>
                    {genres.join('  ·  ')}
                  </AppText>
                ) : null}
              </Animated.View>
            ) : null}

            <TVFocusGuide trapFocusLeft trapFocusRight style={{
              alignItems: 'center', flexDirection: 'row', gap: 12,
              justifyContent: editorial ? 'flex-start' : 'center', marginTop: 13, width: '100%',
            }}>
              <TVFocusable
                ref={watchNowRef}
                onLayout={updateWatchNowNode}
                accessibilityRole="button"
                accessibilityLabel="Watch now"
                disabled={!hero?.link}
                onPress={openDetails}
                onFocus={() => {heroActionsFocused.current = true;}}
                onBlur={() => {heroActionsFocused.current = false;}}
                nextFocusUp={topFocusNode}
                borderRadius={5}
                style={{
                  alignItems: 'center', flexDirection: 'row', gap: 7, borderRadius: 5,
                  paddingHorizontal: 18, paddingVertical: 9, minHeight: 49, minWidth: 123,
                  backgroundColor: watchNowColor, justifyContent: 'center',
                }}>
                <MaterialCommunityIcons name="play" size={23} color={getReadableContentColor(watchNowColor)} />
                <AppText role="labelLargeEmphasized" style={{color: getReadableContentColor(watchNowColor), fontWeight: '800', letterSpacing: 1}}>WATCH</AppText>
              </TVFocusable>
              {showHeroLibraryButton && <HeroTopButton
                filled icon={inLibrary ? 'check' : 'plus'} iconColor={isLight ? colors.onSurface : IVORY}
                label={inLibrary ? 'Saved to Library' : 'Add to Library'} onPress={toggleLibrary}
                nextFocusLeft={watchNowNode} nextFocusUp={topFocusNode} />}
            </TVFocusGuide>
          </Animated.View>
          {readyLinks.length > 1 && (
            <View style={{bottom: 7, right: isTV ? 30 : 22, flexDirection: 'row', alignItems: 'center', position: 'absolute'}}>
              {heroes.map((post, index) => (
                <Pressable key={post.link} focusable={false}
                  accessible={!isTV} accessibilityRole="button"
                  accessibilityLabel={`Featured title ${index + 1} of ${heroes.length}: ${post.title}`}
                  accessibilityState={{selected: index === activeIndex}}
                  onPress={() => jump(index)}
                  style={{paddingHorizontal: 4, minHeight: 35, justifyContent: 'center'}}>
                  <View style={{
                    height: 4, width: index === activeIndex ? 22 : 10, borderRadius: 2,
                    backgroundColor: index === activeIndex ? watchNowColor : isLight ? 'rgba(0,0,0,0.27)' : 'rgba(246,232,215,0.36)',
                  }} />
                </Pressable>
              ))}
            </View>
          )}

          {libraryItem && (
            <LibraryCollectionDialog
              visible
              item={libraryItem}
              onClose={() => setLibraryItem(null)}
            />
          )}

          {/* Full-screen Search Overlay with Auto-completion Suggestions */}
{!externalControls && <HomeProviderSearch searchActive={searchActive} setSearchActive={setSearchActive} />}
        </View>
      </GestureDetector>
    );
  },
);

Hero.displayName = 'Hero';

export default Hero;
