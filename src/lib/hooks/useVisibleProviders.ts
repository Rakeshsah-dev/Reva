import {useMemo} from 'react';
import {supportsPlayback} from '../providers/compatibility';
import {providerOrderKey} from '../providerOrder';
import type {ProviderExtension} from '../storage/extensionStorage';
import useContentStore from '../zustand/contentStore';
import useNavigationPreferencesStore from '../zustand/navigationPreferencesStore';

export const isProviderVisible = (provider: ProviderExtension, hideAdult: boolean) =>
  !hideAdult || provider.adult !== true;

export function useVisibleInstalledProviders() {
  const providers = useContentStore(state => state.installedProviders);
  const hideAdult = useNavigationPreferencesStore(state => state.hideAdultProviders);
  return useMemo(
    () => providers.filter(provider => supportsPlayback(provider) && isProviderVisible(provider, hideAdult)),
    [hideAdult, providers],
  );
}

export function useBrowsingProvider() {
  const selected = useContentStore(state => state.provider);
  const providers = useContentStore(state => state.installedProviders);
  const hideAdult = useNavigationPreferencesStore(state => state.hideAdultProviders);
  return useMemo(() => {
    const installed = providers.find(provider => providerOrderKey(provider) === providerOrderKey(selected));
    if (supportsPlayback(installed ?? selected) && isProviderVisible(installed ?? selected, hideAdult)) return selected;
    return providers.find(provider => supportsPlayback(provider) && isProviderVisible(provider, hideAdult)) ?? {...selected, value: ''};
  }, [hideAdult, providers, selected]);
}
