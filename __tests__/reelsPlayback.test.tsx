import React from 'react';
import renderer, {act} from 'react-test-renderer';
import SceneVideo from '../src/screens/home/reels/SceneVideo';

const mockSeek = jest.fn();
jest.mock('react-native-video', () => {
  const ReactLib = require('react');
  return {
    __esModule: true,
    ViewType: {TEXTURE: 1},
    ResizeMode: {COVER: 'cover', CONTAIN: 'contain'},
    default: ReactLib.forwardRef((props: unknown, ref: unknown) => {
      ReactLib.useImperativeHandle(ref, () => ({seek: mockSeek}));
      return ReactLib.createElement('MockVideo', props);
    }),
  };
});

const onPosition = jest.fn();
const onFinish = jest.fn();
const onFailure = jest.fn();
const clip = (
  <SceneVideo
    stream={{link: 'https://example.org/film', type: 'hls', server: 'Test'}}
    seed={0}
    muted={false}
    paused={false}
    fill={false}
    onPosition={onPosition}
    onFinish={onFinish}
    onFailure={onFailure}
  />
);
let tree: renderer.ReactTestRenderer;
const video = () => tree.root.findByType('MockVideo' as any).props;

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  act(() => {
    tree = renderer.create(clip);
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.useRealTimers();
});

it('waits for a confirmed seek, then stops and advances only once at the clip boundary', () => {
  expect(video().source).toMatchObject({type: 'm3u8', shouldCache: false});
  act(() => video().onLoad({duration: 1000, isSeekable: true}));
  expect(mockSeek).toHaveBeenCalledWith(80, 0);
  act(() => video().onProgress({currentTime: 1}));
  expect(video().paused).toBe(true);
  expect(video().muted).toBe(true);
  expect(onPosition).not.toHaveBeenCalled();
  act(() => video().onSeek({currentTime: 80}));
  expect(video().paused).toBe(false);
  expect(video().muted).toBe(false);
  act(() => video().onProgress({currentTime: 99.5}));
  expect(onPosition).toHaveBeenLastCalledWith(99.5, {start: 80, end: 110});
  expect(onFinish).not.toHaveBeenCalled();
  act(() => {
    video().onProgress({currentTime: 110});
    video().onEnd();
  });
  expect(video().paused).toBe(true);
  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFailure).not.toHaveBeenCalled();
});

it.each([{isSeekable: false}, {isLive: true}, {duration: 0}])(
  'rejects an incompatible source %p before exposing its frames',
  event => {
    act(() => video().onLoad({duration: 600, ...event}));
    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(mockSeek).not.toHaveBeenCalled();
    expect(video().paused).toBe(true);
    expect(video().muted).toBe(true);
  },
);

it('does not count buffering or time paused as watched seconds', () => {
  act(() => video().onLoad({duration: 1000}));
  act(() => video().onProgress({currentTime: 80.1}));
  act(() => tree.update(React.cloneElement(clip, {paused: true})));
  act(() => jest.advanceTimersByTime(60000));
  expect(onFinish).not.toHaveBeenCalled();
  expect(onFailure).not.toHaveBeenCalled();
  expect(video().paused).toBe(true);
});

it('fails over once when the server never completes seeking', () => {
  act(() => video().onLoad({duration: 1000}));
  act(() => jest.advanceTimersByTime(15000));
  act(() => video().onError({}));
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onFinish).not.toHaveBeenCalled();
});

it('clears its timeout on a swipe or when the screen loses focus', () => {
  act(() => tree.unmount());
  act(() => jest.advanceTimersByTime(20000));
  expect(onFailure).not.toHaveBeenCalled();
});
