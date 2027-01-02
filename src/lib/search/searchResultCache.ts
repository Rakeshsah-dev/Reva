import {BoundedCache} from '../performance/boundedCache';
import {isProviderCacheDisabled} from '../providers/cachePolicy';
import type {Post} from '../providers/types';

/** Short-lived exact-query cache; never cache failures, empty results, or
 * provider settings-dependent results. Include source and version identity. */
type SearchSource = {
  value: string;
  source?: {author: string; url: string};
  version?: string;
  hasSettings?: boolean;
  disableCache?: boolean;
};
const MAX_POSTS = 160;
const TTL_MS = 90_000;
type Entry = {posts: Post[]; at: number};
const cache = new BoundedCache<string, Entry>(16);
let generation = 0;
export function searchCacheKey(source: SearchSource, query: string): string | undefined {
  if (source.hasSettings || source.disableCache === true || isProviderCacheDisabled(source.value) || !source.source?.author || !source.source?.url || !source.version || !query) return undefined;
  return JSON.stringify([source.source.author, source.source.url, source.value, source.version, query]);
}
export async function searchWithRecentResults(
  source: SearchSource, query: string, signal: AbortSignal,
  search: () => Promise<Post[]>,
): Promise<Post[]> {
  if (signal.aborted) throw new Error('Provider request aborted');
  const key = searchCacheKey(source, query);
  if (key) {
    const entry = cache.get(key);
    if (entry && Date.now() - entry.at >= 0 && Date.now() - entry.at < TTL_MS) return entry.posts;
    if (entry) cache.delete(key);
  }
  const started = generation;
  const posts = await search();
  if (!signal.aborted && started === generation && key && !source.disableCache && !isProviderCacheDisabled(source.value) && posts.length && posts.length <= MAX_POSTS) {
    cache.set(key, {posts, at: Date.now()});
  }
  return posts;
}
export const clearRecentSearchResults = () => { generation++; cache.clear(); };
