import {expect, it, jest} from '@jest/globals';
import {checkDownloadPlayback} from '../src/lib/player/downloadedPlayback';

it('opens only a completed file on this device', async () => {
  const exists = jest.fn<(path: string) => Promise<boolean>>().mockResolvedValue(true);
  for (const path of [
    '/data/user/0/reva/movie.mp4',
    'file:///storage/emulated/0/Download/movie.mp4',
    'content://downloads/my_downloads/42',
  ]) {
    await expect(checkDownloadPlayback('completed', path, exists)).resolves.toBe('ready');
    expect(exists).toHaveBeenLastCalledWith(path);
  }
  for (const path of ['https://cdn.example/movie.mp4', '//host/movie.mp4', 'file://host/movie.mp4', '']) {
    await expect(checkDownloadPlayback('completed', path, exists)).resolves.toBe('not-ready');
  }
  await expect(checkDownloadPlayback('downloading', '/tmp/movie.mp4', exists)).resolves.toBe('not-ready');
  expect(exists).toHaveBeenCalledTimes(3);
});

it('distinguishes a missing download from a folder permission error', async () => {
  await expect(checkDownloadPlayback('completed', '/tmp/movie.mp4', async () => false)).resolves.toBe('missing');
  await expect(checkDownloadPlayback('completed', '/tmp/movie.mp4', async () => {
    throw new Error('Permission denied');
  })).resolves.toBe('inaccessible');
});
