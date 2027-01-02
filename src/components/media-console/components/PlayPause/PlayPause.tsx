// @ts-nocheck
import React, {createRef} from 'react';
import {Platform, TouchableHighlight} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {controlForegroundColor} from '../../../../lib/player/controlStyle';
import {Control} from '../Control';
import {NullControl} from '../NullControl';
import type {VideoAnimations} from '../../types';
import {styles} from './styles';
import {Loader} from '../Loader';
import {COPPER_PLAYER} from '../../../../theme/copperPlayer';

export const playPauseRef = createRef<TouchableHighlight>();

interface PlayPauseProps {
  animations: VideoAnimations;
  disablePlayPause: boolean;
  paused: boolean;
  buffering: boolean;
  togglePlayPause: () => void;
  resetControlTimeout: () => void;
  showControls: boolean;
  primaryColor: string;
  controlScale?: number;
  copperCinema?: boolean;
  controlOpacity?: number;
}

// The rewind/forward buttons live in their own layer (see SeekControls) so the
// double-tap seek animation stays visible while the controls are hidden.
export const PlayPause = ({
  animations: {AnimatedView, ...animations},
  disablePlayPause,
  paused,
  buffering,
  togglePlayPause,
  resetControlTimeout,
  showControls,
  primaryColor,
  controlScale = 1,
  copperCinema = false,
  controlOpacity = 1,
}: PlayPauseProps) => {
  const animatedStyles = {
    zIndex: 99999,
  };

  if (disablePlayPause) {
    return <NullControl />;
  }

  return (
    <AnimatedView
      pointerEvents={showControls ? 'box-none' : 'none'}
      style={[styles.container, animatedStyles, animations.controlsOpacity]}>
      <Control
        disabled={!showControls}
        callback={togglePlayPause}
        resetControlTimeout={resetControlTimeout}
        accessibilityRole="button"
        accessibilityLabel={paused ? 'Play video' : 'Pause video'}
        style={copperCinema ? [styles.playContainer, {
          width: 62 * controlScale, height: 62 * controlScale, opacity: controlOpacity,
          justifyContent: 'center', borderRadius: 31 * controlScale, backgroundColor: primaryColor || COPPER_PLAYER.copper,
        }] : styles.playContainer}
        controlRef={playPauseRef}
        {...(Platform.isTV ? {hasTVPreferredFocus: showControls} : {})}>
        {buffering ? (
          <Loader color={primaryColor} />
        ) : (
          <MaterialIcons
            name={paused ? 'play-arrow' : 'pause'}
            size={(copperCinema ? 36 : 70) * controlScale}
            color={copperCinema ? COPPER_PLAYER.ink : controlForegroundColor(controlOpacity)}
            style={Platform.isTV && paused ? {marginLeft: 4} : undefined}
          />
        )}
      </Control>
    </AnimatedView>
  );
};
