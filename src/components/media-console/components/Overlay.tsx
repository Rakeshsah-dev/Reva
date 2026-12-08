import React from 'react';
import {StyleSheet} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import type {VideoAnimations} from '../types';

export const Overlay = ({
  animations: {AnimatedView, controlsOpacity},
}: {
  animations: VideoAnimations;
}) => {
  return (
    <AnimatedView
      pointerEvents="none"
      style={[_styles.overlay, controlsOpacity]}>
      <LinearGradient
        pointerEvents="none"
        colors={[
          'rgba(5, 5, 16, 0.82)',
          'rgba(12, 9, 31, 0.18)',
          'rgba(12, 9, 31, 0.24)',
          'rgba(5, 5, 16, 0.88)',
        ]}
        locations={[0, 0.28, 0.68, 1]}
        style={StyleSheet.absoluteFill}
      />
    </AnimatedView>
  );
};

const _styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    bottom: 0,
    opacity: 0,
  },
});
