import {NativeModules, Platform} from 'react-native';
import {isSubtitleDownloadItem} from './downloadId';
import type {DownloadItem} from './zustand/downloadsStore';
import type {RootStackParamList} from '../App';

const files = (): typeof import('@dr.pogodin/react-native-fs') => require('@dr.pogodin/react-native-fs');
const root = () => `${files().CachesDirectoryPath}/reva-partial`;
const supportedStatus = new Set(['paused', 'interrupted', 'error']);
const native = () => NativeModules.HttpDownloadModule as {
  preparePartialMp4?: (id: string, uri: string, path: string) => Promise<{duration: number}>;
} | undefined;

export const canWatchSavedPart = (item: DownloadItem) =>
  Platform.OS === 'android' && supportedStatus.has(item.status) &&
  item.downloadedBytes > 0 && !isSubtitleDownloadItem(item) && (
    item.sourceType === 'hls' ||
    (item.sourceType === 'http' && (item.videoType?.toLowerCase() === 'mp4' || item.mimeType === 'video/mp4' || /\.mp4$/i.test(item.displayFileName || '')) &&
      item.finalDocumentUri?.startsWith('content://') && !!native()?.preparePartialMp4)
  );

export async function deletePartialPreview(path: string) {
  // Only ever remove our disposable preview directory, not a real download.
  const prefix = root() + '/';
  if (!path.startsWith(prefix) || !/^\d+-[a-z0-9]+\/preview\.mp4$/.test(path.slice(prefix.length))) return;
  await files().unlink(path.slice(0, path.lastIndexOf('/'))).catch(() => undefined);
}

export async function prepareSavedPart(item: DownloadItem) {
  if (!canWatchSavedPart(item)) throw new Error('Pause a supported download first');
  const RNFS = files();
  await RNFS.mkdir(root());
  const dir = `${root()}/${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await RNFS.mkdir(dir);
  const path = `${dir}/preview.mp4`;
  try {
    // Remove abandoned previews older than a day without touching downloads.
    for (const entry of await RNFS.readDir(root())) {
      if (entry.isDirectory() && /^\d+-[a-z0-9]+$/.test(entry.name) &&
        Date.now() - Number(entry.name.split('-')[0]) > 86400000) {
        await RNFS.unlink(entry.path).catch(() => undefined);
      }
    }
    let result: {duration: number};
    if (item.sourceType === 'hls') {
      const {getDownloadStagingDirectory} = await import('./downloadDestination');
      const {preparePartialHls} = await import('./hlsDownloader2');
      result = await preparePartialHls(`${getDownloadStagingDirectory(item.id)}/segments`, dir);
    } else {
      result = await native()!.preparePartialMp4!(item.id, item.finalDocumentUri!, path);
    }
    if (!Number.isFinite(result.duration) || result.duration <= 0) throw new Error('No playable video available');
    // Discard copied segment files after remuxing, keeping only the playable snapshot.
    for (const entry of await RNFS.readDir(dir)) {
      if (entry.name !== 'preview.mp4') await RNFS.unlink(entry.path).catch(() => undefined);
    }
    return {path, duration: result.duration};
  } catch (error) {
    await deletePartialPreview(path);
    throw error;
  }
}

export function partialPlayerParams(item: DownloadItem, path: string): RootStackParamList['Player'] {
  return {
    linkIndex: 0,
    episodeList: [{id: `partial:${item.id}`, title: item.episodeName || item.title, link: path}],
    directUrl: path,
    type: item.type,
    primaryTitle: item.showName || item.title,
    secondaryTitle: 'Saved part · offline',
    poster: {},
    offlineOnly: true,
    partialPreview: true,
  };
}
