import type {RootStackParamList} from '../../App';
import type {EpisodeLink, Link, Stream} from '../providers/types';
import {resolvePostPreview} from '../providers/postPreview';
import {isExcludedQuality} from '../streamQuality';
import {throwIfProviderAborted} from '../sandbox/abort';
import {guardWafPrompts} from '../services/wafSession';
import {providerManager} from '../services/ProviderManager';
import {settingsStorage} from '../storage';
import {toChronologicalEpisodes} from '../utils/episodeProgress';
import type {ReelPost} from './feed';

export interface ResolvedReel {
  player: RootStackParamList['Player'];
  streams: Stream[];
}

// Use the same URL and header checks as poster previews. Only the temporary
// query holds resolved streams. Navigation and library items contain title IDs.
function previewStreams(post: ReelPost, streams: Stream[]): Stream[] {
  const excluded = settingsStorage.getExcludedQualities() || [];
  const seen = new Set<string>();
  const usable: Stream[] = [];
  for (const stream of streams) {
    if (
      !stream ||
      stream.drm ||
      typeof stream.link !== 'string' ||
      (stream.type != null && typeof stream.type !== 'string') ||
      (stream.quality != null && typeof stream.quality !== 'string') ||
      /^(torrent|magnet|live|local|embed|iframe)$/i.test(stream.type) ||
      /\.torrent(?:$|[?#])/i.test(stream.link) ||
      isExcludedQuality(stream.quality, excluded)
    )
      continue;
    const preview = resolvePostPreview({
      ...post,
      preview: {url: stream.link, type: 'video', headers: stream.headers},
    });
    if (!preview || seen.has(preview.url)) continue;
    seen.add(preview.url);
    usable.push({...stream, link: preview.url, headers: preview.headers});
    if (usable.length === 3) break;
  }
  return usable;
}

const hasLink = (e: EpisodeLink) =>
  e &&
  typeof e.link === 'string' &&
  !!e.link.trim() &&
  typeof e.title === 'string' &&
  !!e.title.trim();

async function loadGroup(
  group: Link,
  providerValue: string,
  signal: AbortSignal,
) {
  const direct = Array.isArray(group.directLinks)
    ? group.directLinks.filter(hasLink)
    : [];
  if (direct.length || !group.episodesLink) return direct;
  const episodes = await providerManager.getEpisodes({
    providerValue,
    url: group.episodesLink,
    signal,
    silent: true,
  });
  return episodes.filter(hasLink);
}

async function findStreams(
  post: ReelPost,
  signal: AbortSignal,
): Promise<ResolvedReel> {
  const {provider, link} = post;
  throwIfProviderAborted(signal);
  const info = await providerManager.getMetaData({provider, link, signal});
  throwIfProviderAborted(signal);
  if (
    !Array.isArray(info?.linkList) ||
    /^(live|livetv|tv channel)$/i.test(info.type)
  ) {
    throw new Error('No on-demand content');
  }

  const groups = info.linkList.filter(
    group => group && (group.episodesLink || group.directLinks?.length),
  );
  const firstSeason = groups.find(group =>
    /^(?:season\s*|s)0*1\b/i.test(group.title),
  );
  const movie = info.type === 'movie';
  // Do not move to a later season just because an earlier one is unavailable.
  const candidates = movie ? groups.slice(0, 2) : [firstSeason ?? groups[0]];
  for (const group of candidates) {
    if (!group) continue;
    try {
      const episodes = await loadGroup(group, provider, signal);
      throwIfProviderAborted(signal);
      if (!episodes.length) continue;
      const episodeList = movie
        ? episodes
        : toChronologicalEpisodes(episodes, group.title);
      const streams = await providerManager.getStream({
        providerValue: provider,
        link: episodeList[0].link,
        type: info.type,
        signal,
      });
      throwIfProviderAborted(signal);
      const usable = previewStreams(post, streams);
      if (!usable.length) continue;
      return {
        player: {
          linkIndex: 0,
          episodeList,
          type: info.type,
          primaryTitle: info.title || post.title,
          secondaryTitle: group.title,
          providerValue: provider,
          infoUrl: link,
          poster: {
            poster: info.poster || post.image,
            logo: info.logo,
            background: info.image,
          },
        },
        streams: usable,
      };
    } catch (error) {
      if (signal.aborted || group === candidates[candidates.length - 1])
        throw error;
    }
  }
  throw new Error('No playable scene');
}

// A feed swipe must never open a verification prompt for an adjacent title.
export async function resolveReel(post: ReelPost, parent: AbortSignal) {
  throwIfProviderAborted(parent);
  const controller = new AbortController();
  const abort = () => controller.abort();
  parent.addEventListener('abort', abort);
  const timer = setTimeout(abort, 18000);
  guardWafPrompts(controller.signal, () => false);
  try {
    return await findStreams(post, controller.signal);
  } finally {
    clearTimeout(timer);
    parent.removeEventListener('abort', abort);
  }
}
