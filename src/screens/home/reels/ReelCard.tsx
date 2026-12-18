import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {useQuery} from '@tanstack/react-query';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type {RootStackParamList} from '../../../App';
import AppText from '../../../components/ui/Text';
import GlassReflection from '../../../components/ui/GlassReflection';
import {TVFocusable} from '../../../components/tv';
import {isTV} from '../../../lib/tv/constants';
import {useTVRemote} from '../../../lib/tv/useTVRemote';
import useWatchListStore from '../../../lib/zustand/watchListStore';
import type {ReelPost, Scene} from '../../../lib/reels/feed';
import {resolveReel} from '../../../lib/reels/resolveReel';
import SceneVideo from './SceneVideo';

interface Props {
  post: ReelPost;
  next?: ReelPost;
  providerName: string;
  muted: boolean;
  toggleMute: () => void;
  onNext: () => void;
  onRestart: () => void;
  onWatch: (params: RootStackParamList['Player']) => void;
  canSkip: () => boolean;
  onPlayed: () => void;
}

function useReel(post: ReelPost) {
  return useQuery({
    queryKey: ['reel', post.provider, post.link],
    queryFn: ({signal}) => resolveReel(post, signal),
    networkMode: 'always',
    retry: false,
    refetchOnReconnect: false,
    staleTime: 60000,
    gcTime: 5000,
  });
}

// Observe one query ahead. Unmounting drops the observer and aborts obsolete
// requests, without creating a second player or buffering another movie.
function PrepareNext({post}: {post: ReelPost}) {
  useReel(post);
  return null;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

function Action({
  icon,
  label,
  title,
  onPress,
  primary = false,
}: {
  icon: IconName;
  label: string;
  title?: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const ink = primary ? '#111116' : '#FFFFFF';
  return (
    <TVFocusable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      borderRadius={26}
      hasTVPreferredFocus={isTV && primary}
      style={[
        styles.button,
        title ? styles.pill : styles.round,
        primary && styles.primary,
      ]}>
      {!primary && (
        <GlassReflection light={false} corners={{borderRadius: 26}} />
      )}
      <MaterialCommunityIcons name={icon} color={ink} size={title ? 20 : 23} />
      {title && (
        <AppText
          numberOfLines={1}
          adjustsFontSizeToFit
          role="labelLarge"
          style={{color: ink, flexShrink: 1, fontWeight: '700'}}>
          {title}
        </AppText>
      )}
    </TVFocusable>
  );
}

function clock(time: number) {
  const whole = Math.max(0, Math.floor(time));
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export default function ReelCard({
  post,
  next,
  muted,
  toggleMute,
  onNext,
  onRestart,
  onWatch,
  canSkip,
  onPlayed,
  providerName,
}: Props) {
  const insets = useSafeAreaInsets();
  const query = useReel(post);
  const player = query.data?.player;
  const [server, setServer] = useState(0);
  const stream = query.data?.streams[server];
  const [paused, setPaused] = useState(false);
  const [fill, setFill] = useState(false);
  const [position, setPosition] = useState<{seconds: number; scene: Scene}>();
  const [ended, setEnded] = useState(false);
  const [autoSkip, setAutoSkip] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const tap = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saved = useWatchListStore(s =>
    s.watchList.some(item => item.link === post.link),
  );
  const failed = !query.isFetching && (query.isError || !stream);
  const title = player?.primaryTitle || post.title;
  const episode = player?.episodeList[player.linkIndex];
  const series = player && player.type !== 'movie';
  const ready = !!position;

  const finish = useCallback(() => {
    if (next) onNext();
    else setEnded(true);
  }, [next, onNext]);

  const tryAnother = useCallback(() => {
    setPosition(undefined);
    setServer(previous => previous + 1);
  }, []);

  useEffect(() => {
    if (!failed || !next || !canSkip()) return;
    setAutoSkip(true);
    const timer = setTimeout(onNext, 1200);
    return () => {
      clearTimeout(timer);
      setAutoSkip(false);
    };
  }, [failed, next, canSkip, onNext]);

  useEffect(() => {
    if (ready) onPlayed();
  }, [ready, onPlayed]);

  useEffect(
    () => () => {
      if (tap.current) clearTimeout(tap.current);
    },
    [],
  );

  useEffect(() => {
    if (!savedFlash) return;
    const timer = setTimeout(() => setSavedFlash(false), 1000);
    return () => clearTimeout(timer);
  }, [savedFlash]);

  const save = () => {
    const library = useWatchListStore.getState();
    if (!library.watchList.some(item => item.link === post.link)) {
      library.addItem({
        title,
        provider: post.provider,
        link: post.link,
        poster: player?.poster.poster || post.image,
      });
    }
    setSavedFlash(true);
  };

  const togglePause = () => setPaused(value => !value);
  useTVRemote(event => {
    if (event.eventType === 'playPause' && event.eventKeyAction !== 1)
      togglePause();
  }, ready && !ended);

  const handleTap = () => {
    if (tap.current) {
      clearTimeout(tap.current);
      tap.current = null;
      save();
      return;
    }
    tap.current = setTimeout(() => {
      tap.current = null;
      togglePause();
    }, 240);
  };

  const retry = () => {
    setPaused(false);
    setPosition(undefined);
    setServer(0);
    query.refetch();
  };

  const percent = position
    ? (position.seconds - position.scene.start) /
      (position.scene.end - position.scene.start)
    : 0;

  return (
    <View style={StyleSheet.absoluteFill}>
      {stream && !ended && !failed && !query.isFetching && (
        <SceneVideo
          key={server}
          stream={stream}
          episodeSkips={episode?.skip}
          muted={muted}
          paused={paused}
          fill={fill}
          seed={post.seed}
          onPosition={(seconds, scene) => setPosition({seconds, scene})}
          onFinish={finish}
          onFailure={tryAnother}
        />
      )}
      {ready && !!next && <PrepareNext post={next} />}
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        colors={['#000000aa', '#00000000', '#00000000', '#050508ec']}
        locations={[0, 0.2, 0.59, 1]}
      />
      {ready && !ended && !isTV && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleTap}
          accessibilityRole="button"
          accessibilityLabel={paused ? 'Play scene' : 'Pause scene'}
          accessibilityHint="Double tap the video to save this title"
        />
      )}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.center]}>
        {failed ? (
          <AppText style={styles.message} accessibilityLiveRegion="polite">
            {autoSkip
              ? 'Scene unavailable. Trying the next title…'
              : 'No playable scene for this title.'}
          </AppText>
        ) : ended ? (
          <AppText style={styles.message}>
            You’ve reached the last scene.
          </AppText>
        ) : !ready ? (
          <>
            <ActivityIndicator color="#fff" />
            <AppText style={styles.secondary}>Finding a scene…</AppText>
          </>
        ) : savedFlash || paused ? (
          <View style={styles.feedback}>
            <MaterialCommunityIcons
              name={savedFlash ? 'bookmark-check' : 'play'}
              color="#fff"
              size={32}
            />
            {savedFlash && <AppText style={styles.white}>Saved</AppText>}
          </View>
        ) : null}
      </View>
      <View
        style={[
          styles.tools,
          {top: insets.top + 10, right: insets.right + 16},
        ]}>
        {ready && !ended && (
          <>
            <Action
              label={fill ? 'Fit video' : 'Fill screen'}
              icon={fill ? 'fit-to-screen-outline' : 'fullscreen'}
              onPress={() => setFill(value => !value)}
            />
            <Action
              label={muted ? 'Unmute' : 'Mute'}
              icon={muted ? 'volume-off' : 'volume-high'}
              onPress={toggleMute}
            />
          </>
        )}
      </View>
      <View
        pointerEvents="box-none"
        style={[
          styles.footer,
          {
            bottom: Math.max(18, insets.bottom + 12),
            left: insets.left + 20,
            right: insets.right + 20,
          },
        ]}>
        <View style={styles.row} pointerEvents="box-none">
          <View style={{flex: 1}} pointerEvents="none">
            <AppText
              numberOfLines={1}
              role="labelLarge"
              style={styles.secondary}>
              {[
                providerName,
                player && (series ? 'Series' : 'Movie'),
                series && episode?.title,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </AppText>
            <AppText
              role="headlineMediumEmphasized"
              numberOfLines={2}
              style={styles.title}>
              {title}
            </AppText>
          </View>
          <Action
            label={saved ? 'Saved to Library' : 'Save to Library'}
            icon={saved ? 'bookmark-check' : 'bookmark-outline'}
            onPress={save}
          />
          {!isTV && !!next && (
            <Action label="Next scene" icon="chevron-up" onPress={onNext} />
          )}
        </View>
        {position && !ended && (
          <View style={styles.row} pointerEvents="none">
            <View style={styles.track}>
              <View
                style={[
                  styles.progress,
                  {width: (100 * Math.min(1, percent) + '%') as `${number}%`},
                ]}
              />
            </View>
            <AppText role="labelSmall" style={styles.secondary}>
              {clock(position.scene.end - position.seconds)}
            </AppText>
          </View>
        )}
        {(failed || ended) && !autoSkip ? (
          <View style={styles.row}>
            {failed && (
              <Action
                label="Retry scene"
                title="Retry"
                icon="reload"
                onPress={retry}
              />
            )}
            <Action
              primary
              label={next ? 'Skip title' : 'Shuffle again'}
              title={next ? 'Skip title' : 'Shuffle again'}
              icon={next ? 'skip-next' : 'shuffle-variant'}
              onPress={next ? onNext : onRestart}
            />
          </View>
        ) : player && position && !ended ? (
          <View style={styles.row}>
            <Action
              primary
              label="Watch now"
              icon="play"
              title="Watch now"
              onPress={() => onWatch(player)}
            />
            <Action
              label={'Continue from ' + clock(position.seconds)}
              icon="play-circle-outline"
              title={'From ' + clock(position.seconds)}
              onPress={() =>
                onWatch({...player, reelStartSeconds: position.seconds})
              }
            />
          </View>
        ) : null}
        {isTV && (
          <AppText style={styles.secondary}>
            ↑ ↓ Change scene · Play/Pause
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  white: {color: '#fff'},
  secondary: {color: '#f1f1f6', fontVariant: ['tabular-nums']},
  title: {color: '#fff', letterSpacing: -0.7, marginTop: 3},
  row: {flexDirection: 'row', alignItems: 'center', gap: 10},
  center: {alignItems: 'center', justifyContent: 'center', gap: 12},
  message: {
    color: '#fff',
    fontWeight: '600',
    maxWidth: 280,
    textAlign: 'center',
  },
  feedback: {
    backgroundColor: '#0e0f16aa',
    alignItems: 'center',
    borderRadius: 40,
    padding: 18,
  },
  tools: {position: 'absolute', flexDirection: 'row', gap: 8},
  footer: {position: 'absolute', gap: 14},
  button: {
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#19192399',
    borderWidth: 1,
    borderColor: '#ffffff3a',
    borderRadius: 26,
  },
  round: {height: 48, width: 48},
  pill: {flex: 1, maxWidth: 225, minHeight: 52, paddingHorizontal: 10},
  primary: {backgroundColor: '#ffffff'},
  track: {
    flex: 1,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#ffffff47',
    overflow: 'hidden',
  },
  progress: {backgroundColor: '#fff', height: 4, borderRadius: 4},
});
