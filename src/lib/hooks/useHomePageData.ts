import {isProviderCacheDisabled, useProviderCacheDisabled, cacheScope, transientOptions} from '../providers/cachePolicy';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {Image} from 'react-native';
import {scheduleWhenIdle} from '../performance/idleWork';
import {BoundedCache} from '../performance/boundedCache';
import {throwIfProviderAborted} from '../sandbox/abort';
import {QueryClient, useQuery, useQueryClient} from '@tanstack/react-query';
import {getHomePageData, HomePageData} from '../getHomepagedata';
import {Content} from '../zustand/contentStore';
import {cacheStorage} from '../storage';
import {deduplicatePosts} from '../providers/deduplicatePosts';
import type {Post} from '../providers/types';
import {readHomeCache, encodeHomeCache, HOME_FRESH_MS} from './homeCache';
import type {FeedCatalogFilters} from '../feed/feedTypes';

// Progressive loading keeps unchanged rows by reference. Avoid re-deduplicating
// the whole catalogue every time one more row completes.
const normalizedRows = new WeakMap<HomePageData, HomePageData>();
const normalizeHomePosts = (data: HomePageData[]) =>
  data.map(category => {
    const cached = normalizedRows.get(category);
    if (cached) return cached;
    const normalized = {...category, Posts: deduplicatePosts(category.Posts || [])};
    normalizedRows.set(category, normalized);
    return normalized;
  });

interface UseHomePageDataOptions {
  provider: Content['provider'];
  enabled?: boolean;
  rowFilters?: Record<string, FeedCatalogFilters>;
}

export const useHomePageData = ({
  provider,
  enabled = true,
  rowFilters,
}: UseHomePageDataOptions) => {
  const queryClient = useQueryClient();
  const installedOptOut = useProviderCacheDisabled(provider.value);
  const noCache = installedOptOut || provider.disableCache === true;
  const filtersKey = rowFilters ? JSON.stringify(rowFilters) : '';
  const scope = [
    provider.source?.author || '',
    provider.source?.url || '',
    provider.value,
    provider.version,
    ...cacheScope(noCache),
  ];
  const cacheKey = filtersKey
    ? 'homeData:' + JSON.stringify([...scope, filtersKey])
    : 'homeData:' + JSON.stringify(scope);
  const queryKey = filtersKey
    ? ['homePageData', ...scope, filtersKey]
    : ['homePageData', ...scope];
  const saved = useMemo(() => noCache ? undefined : readHomeCache(cacheStorage.getString(cacheKey)), [cacheKey, noCache]);
  const catalogOptions = {
    queryKey: ['homeCatalog', ...scope],
    queryFn: async ({signal}: {signal: AbortSignal}) => {
      const {providerManager} = await import('../services/ProviderManager');
      return providerManager.getCatalog({
        providerValue: provider.value,
        signal,
      });
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    ...(noCache && transientOptions),
  };
  const catalogQuery = useQuery({
    ...catalogOptions,
    enabled: enabled && !!provider.value,

  });
  const query = useQuery<HomePageData[], Error>({
    queryKey,
    select: normalizeHomePosts,
    queryFn: async ({signal}) => {
      const catalogs = await queryClient.fetchQuery(catalogOptions);
      return getHomePageData(provider, signal, {
        catalogs,
        previousData: noCache ? undefined : queryClient.getQueryData<HomePageData[]>(queryKey),
        rowFilters,
        onCategory: data => {
          // Cancellation retains manual cache writes. Keep partial results
          // stale so returning resumes unfinished rows immediately; query
          // completion supplies the normal freshness timestamp.
          if (!signal.aborted)
            queryClient.setQueryData(queryKey, data, {updatedAt: 0});
        },
      });
    },
    enabled: enabled && !!provider.value,
    staleTime: HOME_FRESH_MS,
    gcTime: 10 * 60 * 1000,
    ...(noCache && transientOptions),
    retry: (count, error) => error.name !== 'AbortError' && count < 2,
    initialData: () => saved?.rows,
    initialDataUpdatedAt: () => saved?.savedAt ?? 0,
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    const rows = query.data;
    if (noCache || !rows?.some(row => row.Posts?.length)) return;
    // Retain useful partial results as well: interrupted loads resume instead
    // of returning to a blank catalogue after an app restart.
    const savedAt = !query.isFetching && !query.isError &&
      rows.every(row => !row.isLoading && !row.error) ? query.dataUpdatedAt : 0;
    const task = scheduleWhenIdle(() => {
      if (!isProviderCacheDisabled(provider.value)) cacheStorage.setString(cacheKey, encodeHomeCache(rows, savedAt));
    });
    return task;
  }, [cacheKey, noCache, provider.value, query.data, query.isFetching, query.isError, query.dataUpdatedAt]);
  return {...query, catalog: catalogQuery.data ?? []};
};

export const HERO_COUNT = 4;
// Extra wait after interactions settle before the other heroes load.
const HERO_PREFETCH_DELAY_MS = 300;
// Prefetched hero details stay fresh this long, so rotating back does not refetch.
const HERO_PREFETCH_STALE_MS = 10 * 60 * 1000;

// Hero links per provider, so tab switches and catalog refetches keep the same heroes.
const heroSelectionCache = new BoundedCache<string, string[]>(32);

const shuffle = <T>(items: T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/** Picks up to HERO_COUNT random posts from all catalogs, kept per provider. */
export const getRandomHeroPosts = (
  homeData: HomePageData[],
  providerValue?: string,
): Post[] => {
  const pool = new Map<string, Post>();
  for (const category of homeData || []) {
    for (const post of category.Posts || []) {
      if (post?.link && !pool.has(post.link)) {
        pool.set(post.link, post);
      }
    }
  }
  if (pool.size === 0) {
    return [];
  }

  if (isProviderCacheDisabled(providerValue)) return Array.from(pool.values()).slice(0, HERO_COUNT);
  const cacheKey = providerValue || 'default';
  const cached = (heroSelectionCache.get(cacheKey) || [])
    .map(link => pool.get(link))
    .filter((post): post is Post => !!post);
  const kept = new Set(cached.map(post => post.link));
  const remaining = Array.from(pool.values()).filter(post => !kept.has(post.link));
  // Prefer titles with artwork but don't exclude content lacking an image.
  const additions = [
    ...shuffle(remaining.filter(post => !!post.image)),
    ...shuffle(remaining.filter(post => !post.image)),
  ].slice(0, HERO_COUNT - cached.length);
  const result = [...cached, ...additions];
  heroSelectionCache.set(cacheKey, result.map(post => post.link));
  return result;
};

// Function to clear hero cache when explicitly refreshing
export const clearHeroCache = (providerValue?: string) => {
  if (providerValue) {
    heroSelectionCache.delete(providerValue);
  } else {
    heroSelectionCache.clear();
  }
};

const heroMetadataKey = (heroLink: string, providerValue: string) => [
  'heroMetadata',
  heroLink,
  providerValue,
];

const heroStorageKey = (heroLink: string, providerValue: string) =>
  `heroMeta:${providerValue}:${heroLink}`;

const readStoredHeroMetadata = (heroLink: string, providerValue: string) => {
  if (isProviderCacheDisabled(providerValue)) return undefined;
  const cached = cacheStorage.getString(
    heroStorageKey(heroLink, providerValue),
  );
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      return undefined;
    }
  }
  return undefined;
};

const fetchHeroMetadata = async (
  heroLink: string,
  providerValue: string,
  signal?: AbortSignal,
) => {
  const {providerManager} = await import('../services/ProviderManager');
  const {default: axios} = await import('axios');

  const info = await providerManager.getMetaData({
    link: heroLink,
    provider: providerValue,
    signal,
  });

  let result = info;
  // Only enrich providers that explicitly opt in to Cinemeta metadata.
  if (info.populateMeta === true && info.imdbId && info.type) {
    try {
      const response = await axios.get(
        `https://v3-cinemeta.strem.io/meta/${info.type}/${info.imdbId}.json`,
        {timeout: 5000, signal},
      );
      result = response.data?.meta || info;
    } catch {
      result = info; // Fallback to original info if Stremio fails
    }
  }

  throwIfProviderAborted(signal);
  if (!isProviderCacheDisabled(providerValue)) cacheStorage.setString(
    heroStorageKey(heroLink, providerValue),
    JSON.stringify(result),
  );
  return result;
};

// Hook for hero metadata with React Query, instant cache load & background revalidation
export const useHeroMetadata = (heroLink: string, providerValue: string) => {
  const noCache = useProviderCacheDisabled(providerValue);
  return useQuery({
    queryKey: [...heroMetadataKey(heroLink, providerValue), ...cacheScope(noCache)],
    queryFn: ({signal}) => fetchHeroMetadata(heroLink, providerValue, signal),
    enabled: !!heroLink && !!providerValue,
    // Stored details still refresh once (initialDataUpdatedAt: 0), but a
    // rotation back to a loaded hero must not refetch it every few seconds.
    staleTime: HERO_PREFETCH_STALE_MS,
    gcTime: 10 * 60 * 1000, // 1 hour
    retry: 2,
    // Use cached data as initial data
    initialData: () => readStoredHeroMetadata(heroLink, providerValue),
    initialDataUpdatedAt: 0,
    refetchOnMount: true,
    ...(noCache && transientOptions),
  });
};

/**
 * Loads one hero's details in the background. Stored details make the hero
 * ready at once and are refreshed quietly. Resolves false when nothing could
 * be loaded.
 */
const prefetchHeroMetadata = async (
  queryClient: QueryClient,
  heroLink: string,
  providerValue: string,
  signal?: AbortSignal,
): Promise<boolean> => {
  if (isProviderCacheDisabled(providerValue)) return true; // Fetch only when displayed.
  const queryKey = heroMetadataKey(heroLink, providerValue);
  if (signal?.aborted) return false;
  const onAbort = () => {
    const query = queryClient.getQueryCache().find({queryKey, exact: true});
    if (query?.getObserversCount() === 0)
      queryClient.cancelQueries({queryKey, exact: true}).catch(() => {});
  };
  signal?.addEventListener('abort', onAbort, {once: true});
  const stored = readStoredHeroMetadata(heroLink, providerValue);
  if (
    stored !== undefined &&
    queryClient.getQueryData(queryKey) === undefined
  ) {
    queryClient.setQueryData(queryKey, stored, {updatedAt: 0});
  }
  try {
    await queryClient.fetchQuery({
      queryKey,
      queryFn: ({signal: querySignal}) =>
        fetchHeroMetadata(heroLink, providerValue, querySignal),
      staleTime: HERO_PREFETCH_STALE_MS,
      retry: 1,
    });
    return true;
  } catch {
    return queryClient.getQueryData(queryKey) !== undefined;
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
};

/**
 * True when an image would look poor stretched across the hero: portrait or
 * square posters and small images.
 */
export const isPosterLikeArtwork = (width: number, height: number) =>
  width / height < 1.2 || width < 1000;

// Cache shape and aspect ratio by URL so artwork shown again is not
// measured again.
type ArtworkShape = {posterLike: boolean; aspectRatio?: number};
const artworkShapeCache = new BoundedCache<string, ArtworkShape>(256);
const pendingArtwork = new Map<string, Promise<ArtworkShape>>();
const measuredArtworkShape = (width: number, height: number): ArtworkShape => ({
  posterLike: isPosterLikeArtwork(width, height),
  aspectRatio: width > 0 && height > 0 ? width / height : undefined,
});

// A prefetched hero and its visible card can ask for the same URL together.
// Share the native measurement until it has completed, including failure.
const measureArtwork = (uri: string): Promise<ArtworkShape> => {
  const cached = artworkShapeCache.get(uri);
  if (cached) return Promise.resolve(cached);
  const pending = pendingArtwork.get(uri);
  if (pending) return pending;
  const request = new Promise<ArtworkShape>(resolve => {
    let settled = false;
    const done = (shape: ArtworkShape) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(shape);
    };
    const timer = setTimeout(() => done({posterLike: false}), 10000);
    try {
      Image.getSize(uri, (w, h) => done(measuredArtworkShape(w, h)),
        () => done({posterLike: false}));
    } catch {
      done({posterLike: false});
    }
  }).then(shape => {
    artworkShapeCache.set(uri, shape);
    return shape;
  }).finally(() => {
    pendingArtwork.delete(uri);
  });
  pendingArtwork.set(uri, request);
  return request;
};

/**
 * Measures an image to decide how to show it as a backdrop. `ready` turns
 * true once the size is known, so callers can wait instead of drawing the
 * image sharp and then switching it to blurred.
 */
export const useArtworkShape = (uri: string | undefined) => {
  const [shape, setShape] = useState<ArtworkShape & {uri: string}>();
  const cached = uri ? artworkShapeCache.get(uri) : undefined;
  useEffect(() => {
    if (!uri || artworkShapeCache.has(uri)) {
      return;
    }
    let cancelled = false;
    measureArtwork(uri).then(measured => {
      if (!cancelled) setShape({uri, ...measured});
    });
    return () => {
      cancelled = true;
    };
  }, [uri]);
  if (cached !== undefined) {
    return {ready: true, ...cached};
  }
  const ready = !!uri && shape?.uri === uri;
  return {ready, posterLike: ready && shape?.posterLike === true, aspectRatio: ready ? shape?.aspectRatio : undefined};
};

/** Measures an image ahead of time so useArtworkShape answers at once. */
export const prefetchArtworkShape = (uri: string | undefined) => {
  if (!uri || artworkShapeCache.has(uri)) {
    return;
  }
  void measureArtwork(uri);
};

/** Keeps the featured position under user control; enriches artwork when idle. */
export const useHeroRotation = (
  posts: Post[],
  providerValue: string,
  paused: boolean,
) => {
  const queryClient = useQueryClient();
  const linksKey = posts.map(post => post.link).join('\n');
  const firstLink = posts[0]?.link || '';
  const [index, setIndex] = useState(0);
  const readyLinks = posts.map(post => post.link);

  const firstQuery = useHeroMetadata(firstLink, providerValue);
  const firstDone =
    !!firstLink &&
    !firstQuery.isFetching &&
    (firstQuery.data !== undefined || firstQuery.isError);

  useEffect(() => {
    setIndex(0);
  }, [firstLink, providerValue]);

  useEffect(() => {
    if (paused || !firstDone || posts.length < 2) {
      return;
    }
    const cancelJobs = posts.slice(1).map(post =>
      scheduleWhenIdle(async signal => {
        if (signal.aborted) return;
        await prefetchHeroMetadata(
          queryClient,
          post.link,
          providerValue,
          signal,
        );
      }, HERO_PREFETCH_DELAY_MS),
    );
    return () => cancelJobs.forEach(cancel => cancel());
  }, [firstDone, linksKey, providerValue, queryClient, paused]);

  // Manual movement remains available even if a provider is slow to enrich
  // the next poster. The existing artwork is safe to show while it fetches.
  const step = useCallback((direction: 1 | -1) => {
    if (posts.length < 2) return;
    setIndex(current => (current + direction + posts.length) % posts.length);
  }, [posts.length]);
  const jump = useCallback((next: number) => {
    if (next >= 0 && next < posts.length) setIndex(next);
  }, [posts.length]);

  const activeIndex = index < posts.length ? index : 0;
  return {
    post: posts[activeIndex] as Post | undefined,
    activeIndex,
    readyLinks,
    step,
    jump,
  };
};
