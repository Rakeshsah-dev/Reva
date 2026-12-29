import {useCallback, useMemo, useSyncExternalStore} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import type {HomePageData} from '../getHomepagedata';
import {readHomeCache} from '../hooks/homeCache';
import {useBrowsingProvider} from '../hooks/useVisibleProviders';
import {cacheStorage} from '../storage';
import {providerRoomKey} from './model';

const EMPTY: HomePageData[] = [];

/** Observes the existing Home query/cache. Never initiates a provider or network request. */
export function useCinemaCatalogue() {
  const provider = useBrowsingProvider();
  const client = useQueryClient();
  const scope = useMemo(() => [
    provider.source?.author || '', provider.source?.url || '', provider.value, provider.version,
  ], [provider.source?.author, provider.source?.url, provider.value, provider.version]);
  const queryKey = useMemo(() => ['homePageData', ...scope], [scope]);
  const providerKey = providerRoomKey(provider);
  const cached = useMemo(() =>
    providerKey ? readHomeCache(cacheStorage.getString('homeData:' + JSON.stringify(scope)))?.rows : undefined,
  [providerKey, scope]);
  const subscribe = useCallback((notify: () => void) => client.getQueryCache().subscribe(() => notify()), [client]);
  const snapshot = useCallback(() => {
    if (!providerKey) return EMPTY;
    return client.getQueryData<HomePageData[]>(queryKey) ?? cached ?? EMPTY;
  }, [providerKey, client, queryKey, cached]);
  const rows = useSyncExternalStore(subscribe, snapshot, snapshot);
  return {
    provider, providerKey, rows,
    isPartial: rows.some(row => row.isLoading || !!row.error),
  };
}
