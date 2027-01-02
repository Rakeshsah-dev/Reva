import {COPPER_DETAILS_ARTWORK_HEIGHT} from './titleDetailsLayout';
import {normalizeContentTags} from '../../../lib/contentTags';
import {fitArtworkSize} from '../../../lib/artworkLayout';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useEffect, useMemo, useState} from 'react';
import {Image, Linking, StyleSheet, View, findNodeHandle, useWindowDimensions} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import type {ResolvedAmbientBackdrop} from '../../../theme/ambientPalette';
import {AmbientHeroScrim} from '../../../theme/AmbientBackdrop';
import SkeletonLoader from '../../../components/Skeleton';
import AppText from '../../../components/ui/Text';
import SynopsisText from './SynopsisText';
import {isTV} from '../../../lib/tv';
import {TVFocusGuide, TVFocusable} from '../../../components/tv';
import useTVNavigationStore from '../../../lib/zustand/tvNavigationStore';

export const shouldShowSearchInOverview = ({
  hasFollow,
  hasWeb,
  hasExploreOrTrailer,
}: {
  hasFollow: boolean;
  hasWeb: boolean;
  hasExploreOrTrailer: boolean;
}): boolean => {
  // Save is always shown; move Search to the menu only when 3+ other actions fit on the page.
  const nonSearchActionCount =
    1 +
    (hasFollow ? 1 : 0) +
    (hasWeb ? 1 : 0) +
    (hasExploreOrTrailer ? 1 : 0);
  return nonSearchActionCount < 3;
};

interface ContentOverviewProps {
  ambientBackdrop?: ResolvedAmbientBackdrop | null;
  /** Sharp artwork fitted at its original ratio over the blurred backdrop. */
  headerPoster?: string;
  headerPosterAspectRatio?: number;
  genres?: string[];
  inLibrary: boolean;
  isFollowing?: boolean;
  isLoading: boolean;
  logo?: string;
  onBack: () => void;
  onTrack?: () => void;
  trackingLabel?: string;
  isTracked?: boolean;
  onFollowShow?: () => void;
  onOpenMenu?: () => void;
  backButtonRef?: React.RefObject<View | null>;
  onBackButtonLayout?: () => void;
  onOpenStory?: () => void;
  exploreRef?: React.RefObject<View | null>;
  onOpenWeb?: () => void;
  onSearchTitle?: () => void;
  onToggleLibrary: () => void;
  onToggleSynopsis: () => void;
  providerName: string;
  rating?: string;
  readMore: boolean;
  runtime?: string;
  synopsis: string;
  synopsisLoading: boolean;
  tags?: string[];
  title?: string;
  trailerUrl?: string;
  year?: string;
}

const HeaderIconButton = ({
  icon,
  label,
  onPress,
  focusRef,
  onLayout,
  preferredFocus = false,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  onLayout?: () => void;
  preferredFocus?: boolean;
}) => {

  return (
    <TVFocusable
      ref={focusRef}
      onLayout={onLayout}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
        }
      }}
      hasTVPreferredFocus={isTV && preferredFocus}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: 'rgba(18, 21, 23, 0.88)',
        borderColor: 'rgba(255, 255, 255, 0.16)',
        borderRadius: 5,
        borderWidth: 1,
        height: 44,
        justifyContent: 'center',
        width: 44,
      }}>
      <MaterialCommunityIcons name={icon} size={26} color="#FFFFFF" />
    </TVFocusable>
  );
};

const InfoAction = ({
  icon,
  label,
  onPress,
  focusRef,
  preferredFocus = false,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  preferredFocus?: boolean;
}) => {
  const colors = useM3Colors();

  return (
    <TVFocusable
      ref={focusRef}
      hasTVPreferredFocus={isTV && preferredFocus}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) {
            useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
          }
        }
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        minHeight: 55,
        backgroundColor: colors.surfaceContainerLow,
        borderRadius: 4,
        borderColor: colors.outlineVariant,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: 4,
        paddingVertical: 8,
      }}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.primary} />
      <AppText
        role="labelMediumEmphasized"
        numberOfLines={2}
        style={{
          color: colors.onSurfaceVariant,
          marginTop: 3,
          textAlign: 'center',
        }}>
        {label}
      </AppText>
    </TVFocusable>
  );
};

const DetailFact = ({index, label, value}: {index: number; label: string; value: string}) => {
  const colors = useM3Colors();

  return (
    <View style={{minWidth: 94, flexGrow: 1, flexBasis: 96, paddingHorizontal: 9, paddingVertical: 9,
      borderLeftWidth: StyleSheet.hairlineWidth, borderColor: colors.outlineVariant}}>
      <AppText role="labelSmallEmphasized" style={{color: colors.primary, fontVariant: ['tabular-nums']}}>
        {String(index + 1).padStart(2, '0')}
      </AppText>
      <AppText role="labelSmall" style={{color: colors.onSurfaceVariant, letterSpacing: 1.25}}>
        {label}
      </AppText>
      <AppText role="labelMediumEmphasized" numberOfLines={2} style={{color: colors.onSurface, marginTop: 2}}>
        {value}
      </AppText>
    </View>
  );
};

const ContentOverview = ({
  ambientBackdrop,
  headerPoster,
  headerPosterAspectRatio,
  genres,
  inLibrary,
  isFollowing = false,
  isLoading,
  logo,
  onBack,
  onTrack,
  trackingLabel,
  isTracked = false,
  onFollowShow,
  onOpenMenu,
  backButtonRef,
  onBackButtonLayout,
  onOpenStory,
  exploreRef,
  onOpenWeb,
  onSearchTitle,
  onToggleLibrary,
  onToggleSynopsis,
  providerName,
  rating,
  readMore,
  runtime,
  synopsis,
  synopsisLoading,
  tags,
  title,
  trailerUrl,
  year,
}: ContentOverviewProps) => {
  const insets = useSafeAreaInsets();
  const {width: screenWidth, height: viewportHeight} = useWindowDimensions();
  const artworkTop = (isTV ? 42 : insets.top + 12) + 8;
  const artworkSize = fitArtworkSize(headerPosterAspectRatio ?? 2 / 3, screenWidth - 48, COPPER_DETAILS_ARTWORK_HEIGHT - artworkTop - 20);
  const colors = useM3Colors();
  const [logoFailed, setLogoFailed] = useState(false);
  const normalizedRating = rating?.replace(/\s*\/\s*10$/i, '').trim();
  const metadata = useMemo(() => [
    {label: 'RUNTIME', value: runtime},
    {label: 'YEAR', value: year},
    {label: 'GENRE', value: normalizeContentTags(genres ?? []).slice(0, 3).join(' · ')},
    {label: 'RATING', value: normalizedRating ? `${normalizedRating}/10` : undefined},
    {label: 'TAGS', value: normalizeContentTags(tags ?? []).slice(0, 3).join(' · ')},
  ].filter((fact): fact is {label: string; value: string} => Boolean(fact.value)),
  [genres, normalizedRating, runtime, tags, year]);
  const trimmedTrailerUrl = trailerUrl?.trim();
  const showSearchInline =
    Boolean(onSearchTitle) &&
    shouldShowSearchInOverview({
      hasFollow: Boolean(onFollowShow),
      hasWeb: Boolean(onOpenWeb),
      hasExploreOrTrailer: Boolean(onOpenStory || trimmedTrailerUrl),
    });

  useEffect(() => {
    setLogoFailed(false);
  }, [logo]);

  return (
    <View>
      <View
        style={{
          height: COPPER_DETAILS_ARTWORK_HEIGHT,
          overflow: 'hidden',
          width: '100%',
        }}>
        {ambientBackdrop ? (
          <AmbientHeroScrim
            backdrop={ambientBackdrop}
            heroHeight={COPPER_DETAILS_ARTWORK_HEIGHT}
            viewportHeight={viewportHeight}
          />
        ) : (
          <LinearGradient
            colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.1)', colors.background]}
            locations={[0, 0.58, 1]}
            style={{
              height: COPPER_DETAILS_ARTWORK_HEIGHT,
              left: 0,
              position: 'absolute',
              right: 0,
              top: 0,
            }}
          />
        )}

        {headerPoster ? (
          <View
            pointerEvents="none"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              bottom: 20,
              left: 0,
              position: 'absolute',
              right: 0,
              top: artworkTop,
            }}>
            <View
              style={{
                width: artworkSize.width,
                height: artworkSize.height,
                borderRadius: 5,
                elevation: 5,
                overflow: 'hidden',
              }}>
              <Image
                source={{uri: headerPoster}}
                resizeMode="contain"
                resizeMethod="resize"
                style={{height: '100%', width: '100%'}}
              />
            </View>
          </View>
        ) : null}

        {onOpenMenu && (
          <View style={{position: 'absolute', right: 18, top: isTV ? 42 : insets.top + 12, zIndex: 2}}>
            <HeaderIconButton icon="dots-vertical" label="More options" onPress={onOpenMenu} preferredFocus={false} />
          </View>
        )}
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            left: 12,
            position: 'absolute',
            top: isTV ? 42 : insets.top + 12,
          }}>
          <HeaderIconButton
            focusRef={backButtonRef}
            onLayout={onBackButtonLayout}
            icon="arrow-left"
            label="Go back"
            onPress={onBack}
          />
        </View>
      </View>

      <View style={{backgroundColor: ambientBackdrop ? 'transparent' : colors.background, paddingHorizontal: 20}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 8}}>
          <View style={{height: 2, width: 22, backgroundColor: colors.primary}} />
          <AppText role="labelSmallEmphasized" style={{color: colors.onSurfaceVariant, letterSpacing: 2}}>
            TITLE DETAILS
          </AppText>
        </View>
        {isLoading ? (
          <SkeletonLoader show height={38} width={190} marginVertical={0} />
        ) : logo && !logoFailed ? (
          <Image source={{uri: logo}} accessibilityLabel={title || 'Title artwork'}
            onError={() => setLogoFailed(true)} resizeMode="contain" resizeMethod="resize"
            style={{height: 64, width: 220}} />
        ) : (
          <AppText accessibilityRole="header" role="headlineLargeEmphasized" numberOfLines={3}
            style={{color: colors.onBackground, fontWeight: '800', letterSpacing: -0.8}}>
            {title || 'Unknown title'}
          </AppText>
        )}

        {metadata.length ? (
          <View style={{flexDirection: 'row', flexWrap: 'wrap', marginTop: 14,
            borderBottomWidth: StyleSheet.hairlineWidth, borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: colors.outlineVariant}}>
            {metadata.map((fact, i) => <DetailFact key={fact.label} index={i} {...fact} />)}
          </View>
        ) : null}
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginTop: 20,
          }}>
          <View style={{alignItems: 'center', flexDirection: 'row', flex: 1}}>
            <AppText
              role="titleLargeEmphasized"
              style={{color: colors.onBackground, marginRight: 12}}>
              Synopsis
            </AppText>
            <AppText
              role="labelLargeEmphasized"
              numberOfLines={1}
              style={{color: colors.primary}}>
              {providerName}
            </AppText>
          </View>
        </View>

        {synopsisLoading ? (
          <View style={{gap: 7, marginTop: 12}}>
            <SkeletonLoader show height={18} width="100%" marginVertical={0} />
            <SkeletonLoader show height={18} width="94%" marginVertical={0} />
            <SkeletonLoader show height={18} width="72%" marginVertical={0} />
          </View>
        ) : (
          <SynopsisText
            synopsis={synopsis}
            expanded={readMore}
            onToggle={onToggleSynopsis}
          />
        )}

        <TVFocusGuide
          trapFocusRight={true}
          style={{
            flexDirection: 'row',
            gap: 8,
            marginTop: 18,
          }}>
          {onTrack && <InfoAction icon={isTracked ? 'check-circle' : 'chart-timeline-variant'} label={trackingLabel || 'Track'} onPress={onTrack}/>}
          {onFollowShow ? (
            <InfoAction
              icon={isFollowing ? 'bell-ring' : 'bell-plus-outline'}
              label={isFollowing ? 'Following' : 'Follow'}
              preferredFocus={true}
              onPress={onFollowShow}
            />
          ) : null}
          {showSearchInline && onSearchTitle ? (
            <InfoAction
              icon="magnify"
              label="Search"
              preferredFocus={!onFollowShow}
              onPress={onSearchTitle}
            />
          ) : null}
          {onOpenWeb ? (
            <InfoAction
              icon="web"
              label="Web"
              preferredFocus={!onFollowShow && !(showSearchInline && onSearchTitle)}
              onPress={onOpenWeb}
            />
          ) : null}
          {onOpenStory ? (
            <InfoAction
              icon="book-open-page-variant-outline"
              label="Explore"
              focusRef={exploreRef}
              preferredFocus={
                !onFollowShow &&
                !(showSearchInline && onSearchTitle) &&
                !onOpenWeb
              }
              onPress={onOpenStory}
            />
          ) : trimmedTrailerUrl ? (
            <InfoAction
              icon="movie-play-outline"
              label="Trailer"
              preferredFocus={
                !onFollowShow &&
                !(showSearchInline && onSearchTitle) &&
                !onOpenWeb
              }
              onPress={() => Linking.openURL(trimmedTrailerUrl)}
            />
          ) : null}
          <InfoAction
            icon={inLibrary ? 'bookmark-check' : 'bookmark-plus-outline'}
            label={inLibrary ? 'Saved' : 'Save'}
            preferredFocus={
              !onFollowShow &&
              !(showSearchInline && onSearchTitle) &&
              !onOpenWeb &&
              !onOpenStory &&
              !trimmedTrailerUrl
            }
            onPress={onToggleLibrary}
          />
        </TVFocusGuide>
      </View>
    </View>
  );
};

export default ContentOverview;
