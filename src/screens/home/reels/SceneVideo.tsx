import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet} from 'react-native';
import Video, {ResizeMode, ViewType, type VideoRef} from 'react-native-video';
import type {Stream, SkipInterval} from '../../../lib/providers/types';
import {chooseScene, type Scene} from '../../../lib/reels/feed';

interface Props {
  stream: Stream;
  episodeSkips?: SkipInterval[];
  seed: number;
  paused: boolean;
  muted: boolean;
  fill: boolean;
  onPosition: (seconds: number, scene: Scene) => void;
  onFinish: () => void;
  onFailure: () => void;
}

// One mounted decoder, initially paused and hidden. Confirm that the source
// really sought to our selected window before revealing any audio or video.
export default function SceneVideo({
  stream,
  episodeSkips,
  seed,
  paused,
  muted,
  fill,
  onPosition,
  onFinish,
  onFailure,
}: Props) {
  const video = useRef<VideoRef>(null);
  const windowRef = useRef<Scene | null>(null);
  const finished = useRef(false);
  const [ready, setReady] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [stopped, setStopped] = useState(false);
  const source = useMemo(() => {
    const format = stream.type?.toLowerCase();
    const type =
      format === 'hls' || format === 'm3u8'
        ? 'm3u8'
        : format === 'dash' || format === 'mpd'
          ? 'mpd'
          : undefined;
    return {
      uri: stream.link,
      headers: stream.headers,
      type,
      shouldCache: false,
      minLoadRetryCount: 1,
      bufferConfig: {
        minBufferMs: 3500,
        maxBufferMs: 12000,
        bufferForPlaybackMs: 900,
        bufferForPlaybackAfterRebufferMs: 1750,
        backBufferDurationMs: 0,
      },
    };
  }, [stream]);

  const finish = useCallback(
    (success: boolean) => {
      if (finished.current) return;
      finished.current = true;
      setStopped(true);
      if (success) onFinish();
      else onFailure();
    },
    [onFinish, onFailure],
  );

  useEffect(() => {
    if (stopped || (ready && (!buffering || paused))) return;
    const timer = setTimeout(() => finish(false), 14000);
    return () => clearTimeout(timer);
  }, [ready, stopped, buffering, paused, finish]);

  const update = (seconds: number) => {
    const scene = windowRef.current;
    if (!scene || finished.current || !Number.isFinite(seconds)) return;
    if (seconds < scene.start - 0.5) return;
    if (seconds >= scene.end) {
      finish(ready);
      return;
    }
    if (!ready) {
      if (seconds > scene.start + 2) return;
      setReady(true);
    }
    onPosition(Math.max(scene.start, seconds), scene);
  };

  return (
    <Video
      ref={video}
      testID="reel-video"
      source={source}
      style={[StyleSheet.absoluteFill, {opacity: ready ? 1 : 0}]}
      viewType={ViewType.TEXTURE}
      resizeMode={fill ? ResizeMode.COVER : ResizeMode.CONTAIN}
      paused={stopped || paused || !ready}
      muted={muted || !ready || stopped}
      disableFocus={muted || !ready}
      playInBackground={false}
      playWhenInactive={false}
      controls={false}
      progressUpdateInterval={150}
      onLoad={event => {
        if (finished.current || windowRef.current) return;
        const skips = [episodeSkips, stream.skip].flatMap(value =>
          Array.isArray(value) ? value : [],
        );
        const scene = chooseScene(event.duration, seed, skips);
        if (!scene || event.isLive || event.isSeekable === false) {
          finish(false);
          return;
        }
        windowRef.current = scene;
        video.current?.seek(scene.start, 0);
      }}
      onSeek={event => update(event.currentTime)}
      onProgress={event => {
        if (event.isLive) finish(false);
        else update(event.currentTime);
      }}
      onBuffer={event => setBuffering(event.isBuffering)}
      onError={() => finish(false)}
      onEnd={() => finish(ready)}
    />
  );
}
