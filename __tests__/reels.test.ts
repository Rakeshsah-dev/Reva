import {buildReelFeed, chooseScene} from '../src/lib/reels/feed';
import {resolveReel} from '../src/lib/reels/resolveReel';
import {canPromptWaf} from '../src/lib/services/wafSession';
import {providerManager} from '../src/lib/services/ProviderManager';

jest.mock('../src/lib/services/ProviderManager', () => ({
  providerManager: {
    getMetaData: jest.fn(),
    getStream: jest.fn(),
    getEpisodes: jest.fn(),
  },
}));
jest.mock('../src/lib/storage', () => ({
  settingsStorage: {getExcludedQualities: () => ['2160p']},
}));
jest.mock('../src/lib/sync/syncService', () => ({}));
jest.mock('../src/lib/zustand/continueWatchingStore', () => ({}));

const item = (link: string) => ({title: link, link, image: 'poster'});
const post = {...item('film'), provider: 'catalogue', seed: 0.5};
const signal = () => new AbortController().signal;
const mockProvider = jest.mocked(providerManager);
const stream = {
  server: 'First',
  type: 'm3u8',
  link: 'https://example.org/demo.m3u8',
};
const movie = {
  title: 'Film',
  image: 'wide',
  synopsis: '',
  type: 'movie',
  linkList: [
    {title: 'Watch', directLinks: [{link: 'film-a', title: 'Feature'}]},
  ],
};
beforeEach(() => {
  jest.resetAllMocks();
  mockProvider.getMetaData.mockResolvedValue(movie);
  mockProvider.getStream.mockResolvedValue([stream]);
});

it('mixes rows without duplicates, keeping discoveries ahead of familiar titles', () => {
  const rows = [
    {
      Posts: [
        item('other'),
        item('other'),
        {...item('hidden'), provider: 'private'},
      ],
    },
    {Posts: [item('new'), item('saved'), item('')]},
  ];
  const result = buildReelFeed(rows, 'source', new Set(['saved']), () => 0.99);
  expect(result.map(p => p.link)).toEqual(['new', 'other', 'saved']);
  expect(result.every(p => p.provider === 'source')).toBe(true);
  expect(rows[0].Posts).toHaveLength(3);
});

it('bounds scenes, respects skip markers and omits invalid durations', () => {
  for (const duration of [0, 1, 59, Infinity, NaN])
    expect(chooseScene(duration, 0.4)).toBeNull();
  expect(chooseScene(60, 0)).toEqual({start: 8, end: 23});
  expect(chooseScene(2000, 0, [{from: 0, to: 200}])).toEqual({
    start: 200,
    end: 230,
  });
  expect(chooseScene(2000, 0.8, [{from: 0, to: 900}])).toBeNull();
  for (const duration of [120, 800, 2500, 6500, 16000]) {
    for (const seed of [0, 0.4, 0.99999]) {
      const scene = chooseScene(duration, seed)!;
      expect(scene.end - scene.start).toBe(30);
      expect(scene.start).toBeLessThanOrEqual(Math.min(1500, duration * 0.27));
      expect(scene.end).toBeLessThan(duration);
    }
  }
});

it('requests an actual feature stream, with no preview file or download', async () => {
  const result = await resolveReel(post, signal());
  expect(mockProvider.getEpisodes).not.toHaveBeenCalled();
  const request = mockProvider.getStream.mock.calls[0][0];
  expect(request).toMatchObject({
    link: 'film-a',
    providerValue: 'catalogue',
    type: 'movie',
  });
  expect(request.isDownload).toBeFalsy();
  expect(canPromptWaf(request.signal)).toBe(false);
  expect(result.player).toMatchObject({
    infoUrl: post.link,
    linkIndex: 0,
    providerValue: post.provider,
  });
  expect(result.player).not.toHaveProperty('initialStream');
  expect(result.streams[0].link).toBe(stream.link);
});

it('chooses the first season and episode even from descending lists', async () => {
  mockProvider.getMetaData.mockResolvedValue({
    ...movie,
    type: 'series',
    linkList: [
      {title: 'Season 2', episodesLink: 's2'},
      {title: 'Season 1', episodesLink: 's1'},
    ],
  });
  mockProvider.getEpisodes.mockResolvedValue(
    [3, 2, 1].map(n => ({title: 'Episode ' + n, link: 'e' + n})),
  );
  const result = await resolveReel(post, signal());
  expect(mockProvider.getEpisodes).toHaveBeenCalledWith(
    expect.objectContaining({url: 's1', silent: true}),
  );
  expect(result.player.episodeList.map(e => e.link)).toEqual([
    'e1',
    'e2',
    'e3',
  ]);
  expect(mockProvider.getStream).toHaveBeenCalledWith(
    expect.objectContaining({link: 'e1', type: 'series'}),
  );
});

it('skips unsuitable URLs, protected streams, excluded qualities and duplicate streams', async () => {
  mockProvider.getStream.mockResolvedValue([
    {...stream, type: 'torrent'},
    {...stream, type: 'live'},
    {...stream, quality: '4K'},
    {...stream, drm: {type: 'widevine'}},
    {...stream, link: 'file:///movie.mp4'},
    {...stream, link: 'http://127.0.0.1:9999/file'},
    {...stream, headers: {Accept: 'video/*', Bad: 'a\nb'}},
    stream,
  ]);
  const result = await resolveReel(post, signal());
  expect(result.streams).toHaveLength(1);
  expect(result.streams[0].headers).toEqual({Accept: 'video/*'});
  expect(JSON.stringify(result.player)).not.toContain('video/*');
});

it('does not request a live stream and falls back to another movie group', async () => {
  mockProvider.getMetaData.mockResolvedValueOnce({...movie, type: 'live'});
  await expect(resolveReel(post, signal())).rejects.toThrow('on-demand');
  expect(mockProvider.getStream).not.toHaveBeenCalled();
  mockProvider.getMetaData.mockResolvedValueOnce({
    ...movie,
    linkList: [
      ...movie.linkList,
      {title: 'Second', directLinks: [{title: 'Film', link: 'alt'}]},
    ],
  });
  mockProvider.getStream.mockResolvedValueOnce([]);
  const result = await resolveReel(post, signal());
  expect(result.player.episodeList[0].link).toBe('alt');
});

it('cancels in-flight work and does not start another provider call after a swipe', async () => {
  const controller = new AbortController();
  mockProvider.getMetaData.mockImplementationOnce(async () => {
    controller.abort();
    return movie;
  });
  await expect(resolveReel(post, controller.signal)).rejects.toMatchObject({
    name: 'AbortError',
  });
  expect(mockProvider.getStream).not.toHaveBeenCalled();
  expect(mockProvider.getMetaData.mock.calls[0][0].signal?.aborted).toBe(true);
});
