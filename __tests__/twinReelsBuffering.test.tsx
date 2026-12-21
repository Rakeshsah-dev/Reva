import React from 'react';
import {AccessibilityInfo, Animated} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import TwinReelsBuffering, {
  BUFFER_VISIBILITY_DELAY_MS,
} from '../src/components/player/TwinReelsBuffering';

jest.mock('react-native-svg', () => {
  const react = require('react');
  return {
    __esModule: true,
    default: (props: object) => react.createElement('TestSvg', props),
    Circle: (props: object) => react.createElement('TestCircle', props),
  };
});

describe('Copper Cinema Twin Reels', () => {
  let tree: renderer.ReactTestRenderer | undefined;
  const shown = () => (
    tree?.root.findAllByProps({testID: 'twin-reels-buffering'}).length ?? 0
  ) > 0;
  const start = jest.fn();
  const stop = jest.fn();
  const remove = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({remove} as never);
    jest.spyOn(Animated, 'loop').mockReturnValue({start, stop, reset: jest.fn()});
  });

  afterEach(() => {
    act(() => tree?.unmount());
    tree = undefined;
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('never flashes for a buffer that ends before the delay', async () => {
    await act(async () => {tree = renderer.create(<TwinReelsBuffering active />);});
    act(() => {jest.advanceTimersByTime(BUFFER_VISIBILITY_DELAY_MS - 1);});
    expect(shown()).toBe(false);
    act(() => tree?.update(<TwinReelsBuffering active={false} />));
    act(() => {jest.advanceTimersByTime(BUFFER_VISIBILITY_DELAY_MS + 100);});
    expect(shown()).toBe(false);
    expect(start).not.toHaveBeenCalled();
  });

  it('shows both stationary reels and an accessible label with reduced motion', async () => {
    await act(async () => {tree = renderer.create(<TwinReelsBuffering active />);});
    act(() => {jest.advanceTimersByTime(BUFFER_VISIBILITY_DELAY_MS);});
    expect(shown()).toBe(true);
    expect(tree?.root.findByProps({testID: 'twin-reels-buffering'}).props.accessibilityLabel).toBe('Buffering…');
    expect(tree?.root.findAllByProps({testID: 'twin-reels-left'}).length).toBeGreaterThan(0);
    expect(tree?.root.findAllByProps({testID: 'twin-reels-right'}).length).toBeGreaterThan(0);
    expect(start).not.toHaveBeenCalled();
  });

  it('stops the animation and hides the indicator immediately when playback resumes', async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(false);
    await act(async () => {tree = renderer.create(<TwinReelsBuffering active />);});
    act(() => {jest.advanceTimersByTime(BUFFER_VISIBILITY_DELAY_MS);});
    expect(start).toHaveBeenCalledTimes(1);
    act(() => tree?.update(<TwinReelsBuffering active={false} />));
    expect(shown()).toBe(false);
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
