import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Image,
  StyleSheet,
  View,
  type ViewToken,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type {RootStackParamList} from '../../App';
import {TVFocusable} from '../../components/tv';
import AppText from '../../components/ui/Text';
import {isTV} from '../../lib/tv/constants';
import {useTVRemote} from '../../lib/tv/useTVRemote';
import {useBrowsingProvider} from '../../lib/hooks/useVisibleProviders';
import {useHomePageData} from '../../lib/hooks/useHomePageData';
import useWatchListStore from '../../lib/zustand/watchListStore';
import useContinueWatchingStore from '../../lib/zustand/continueWatchingStore';
import {buildReelFeed, type ReelPost} from '../../lib/reels/feed';
import ReelCard from './reels/ReelCard';

type Props = NativeStackScreenProps<RootStackParamList, 'Flicks'>;
const visibility = {itemVisiblePercentThreshold: 60, minimumViewTime: 30};

export default function Flicks({navigation}: Props) {
  const provider = useBrowsingProvider();
  // Reuse the active Home query. Opening Reels should not refetch the catalogue.
  const {data, isFetching, refetch} = useHomePageData({
    provider,
    enabled: false,
  });
  const [posts, setPosts] = useState<ReelPost[]>([]);
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(
    AppState.currentState !== 'background' &&
      AppState.currentState !== 'inactive',
  );
  const active = focused && foreground;
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [height, setHeight] = useState(0);
  const list = useRef<FlatList<ReelPost>>(null);
  const failures = useRef(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state =>
      setForeground(state === 'active'),
    );
    return () => sub.remove();
  }, []);

  const mix = useCallback(() => {
    const familiar = new Set<string>();
    for (const item of useWatchListStore.getState().watchList) {
      if (item.provider === provider.value) familiar.add(item.link);
    }
    for (const item of useContinueWatchingStore.getState().items) {
      if (item.providerValue === provider.value) familiar.add(item.infoUrl);
    }
    return buildReelFeed(data || [], provider.value, familiar);
  }, [data, provider.value]);

  // Freeze ordering for this visit, even as other Home rows finish loading.
  useEffect(() => {
    if (posts.length && posts[0].provider === provider.value) return;
    const fresh = mix();
    if (fresh.length || posts.length) setPosts(fresh);
    setIndex(0);
  }, [posts.length, posts[0]?.provider, provider.value, mix]);

  const move = useCallback(
    (next: number) => {
      if (next < 0 || next >= posts.length) return;
      list.current?.scrollToOffset({offset: next * height, animated: !isTV});
      if (isTV) setIndex(next);
    },
    [height, posts.length],
  );

  const nextPage = useCallback(() => move(index + 1), [index, move]);

  const restart = useCallback(() => {
    failures.current = 0;
    setPosts(mix());
    setIndex(0);
    list.current?.scrollToOffset({offset: 0, animated: false});
  }, [mix]);

  const onVisible = useRef(({viewableItems}: {viewableItems: ViewToken[]}) => {
    const current = viewableItems[0]?.index;
    if (current != null && !isTV) setIndex(current);
  }).current;

  useTVRemote(event => {
    if (event.eventKeyAction === 1) return;
    if (event.eventType === 'up') move(index - 1);
    if (event.eventType === 'down') move(index + 1);
  }, active);

  const canSkip = useCallback(() => ++failures.current < 3, []);
  const played = useCallback(() => {
    failures.current = 0;
  }, []);
  const open = useCallback(
    (params: RootStackParamList['Player']) => {
      if (navigation.isFocused()) navigation.push('Player', params);
    },
    [navigation],
  );

  return (
    <View
      style={styles.screen}
      onLayout={event => setHeight(event.nativeEvent.layout.height)}>
      {focused && <StatusBar style="light" />}
      {height > 0 && posts.length > 0 ? (
        <FlatList
          ref={list}
          key={height}
          data={posts}
          keyExtractor={item => item.link}
          initialScrollIndex={index}
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          scrollEnabled={!isTV}
          initialNumToRender={2}
          maxToRenderPerBatch={3}
          windowSize={3}
          updateCellsBatchingPeriod={16}
          removeClippedSubviews={!isTV}
          getItemLayout={(_, i) => ({
            length: height,
            offset: height * i,
            index: i,
          })}
          onViewableItemsChanged={onVisible}
          viewabilityConfig={visibility}
          renderItem={({item, index: page}) => (
            <View style={{height, backgroundColor: '#121517'}}>
              {!!item.image && (
                <Image
                  style={[StyleSheet.absoluteFill, {opacity: 0.30}]}
                  blurRadius={0}
                  resizeMode="cover"
                  source={{uri: item.image}}
                />
              )}
              {page === index && active && item.provider === provider.value ? (
                <ReelCard
                  key={item.link + ':' + item.seed}
                  post={item}
                  next={posts[page + 1]}
                  providerName={provider.display_name}
                  muted={muted}
                  toggleMute={() => setMuted(previous => !previous)}
                  onNext={nextPage}
                  onRestart={restart}
                  onWatch={open}
                  canSkip={canSkip}
                  onPlayed={played}
                />
              ) : null}
            </View>
          )}
        />
      ) : (
        <View style={styles.empty}>
          {isFetching || !height ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <AppText role="titleLarge" style={styles.white}>
                No scenes here yet
              </AppText>
              <AppText style={styles.hint}>
                Refresh this catalogue or choose a different provider on Home.
              </AppText>
              <TVFocusable
                accessibilityLabel="Refresh catalogue"
                accessibilityRole="button"
                onPress={() => refetch()}
                style={styles.refresh}>
                <AppText style={styles.white}>Refresh</AppText>
              </TVFocusable>
            </>
          )}
        </View>
      )}
      <View
        pointerEvents="box-none"
        style={[styles.header, {top: insets.top + 10, left: insets.left + 16}]}>
        <TVFocusable
          accessibilityLabel="Close Flicks"
          accessibilityRole="button"
          style={styles.back}
          borderRadius={24}
          onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" color="#fff" size={24} />
        </TVFocusable>
        <AppText role="titleLarge" style={[styles.white, {fontWeight: '800'}]}>
          Flicks
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#121517'},
  header: {
    position: 'absolute',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  back: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#FFFFFF35',
    backgroundColor: '#12121680',
  },
  white: {color: '#fff'},
  hint: {color: '#ccc', textAlign: 'center', maxWidth: 280},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12},
  refresh: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 30,
    backgroundColor: '#ffffff26',
  },
});
