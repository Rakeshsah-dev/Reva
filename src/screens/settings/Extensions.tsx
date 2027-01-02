import {useFocusEffect} from '@react-navigation/native';
import React, {useState, useEffect, useMemo, useCallback, useRef} from 'react';
import {
  View,
  ScrollView,
  FlatList,
  RefreshControl,
  BackHandler,
  findNodeHandle,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {SettingsStackParamList} from '../../App';
import {MaterialCommunityIcons, FontAwesome6} from '@expo/vector-icons';
import useContentStore from '../../lib/zustand/contentStore';
import {
  extensionStorage,
  ProviderExtension,
  ProviderSource,
} from '../../lib/storage/extensionStorage';
import {extensionManager} from '../../lib/services/ExtensionManager';
import {providerManager} from '../../lib/services/ProviderManager';
import {
  updateProvidersService,
  UpdateInfo,
} from '../../lib/services/UpdateProviders';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {settingsStorage} from '../../lib/storage';
import ProviderSourceManager from './components/ProviderSourceManager';
import BulkProviderInstaller from './components/BulkProviderInstaller';
import {bulkInstallCandidates} from '../../lib/services/bulkProviderInstall';
import CopperSettingsHeading from './components/CopperSettingsHeading';
import ProviderCard, {ProviderTestStatus} from './components/ProviderCard';
import {isProviderVisible} from '../../lib/hooks/useVisibleProviders';
import {
  canBrowseProviderOnHome,
  hasProviderCapability,
  isCatalogOnlyProvider,
} from '../../lib/providers/capabilities';
import {deprecatedProviderKeys} from '../../lib/providers/deprecatedProviders';
import {getProviderSourceDisplayName} from '../../lib/providers/providerSources';
import {isLocalFileSourceUrl} from '../../lib/services/localProviderBundle';
import useNavigationPreferencesStore from '../../lib/zustand/navigationPreferencesStore';
import {
  ProviderDiagnosticError,
  testProvider,
} from '../../lib/services/providerDiagnostics';
import AppDialog, {
  AppDialogAction,
  AppDialogVariant,
} from '../../components/AppDialog';
import ProviderTestProgressDialog, {
  ProviderTestStepState,
} from '../../components/ProviderTestProgressDialog';
import ProviderSettingsModal from './components/ProviderSettingsModal';
import type {ProviderDiagnosticProgress} from '../../lib/services/providerDiagnostics';
import {useSettingsTopBlur} from '../../components/ui/SettingsTopBlur';
import AppText from '../../components/ui/Text';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {TVFocusable, TVFocusGuide} from '../../components/tv';
import {isTV} from '../../lib/tv';
import useTVNavigationStore from '../../lib/zustand/tvNavigationStore';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';

type Props = NativeStackScreenProps<SettingsStackParamList, 'Extensions'>;

interface DialogState {
  title: string;
  message: string;
  variant: AppDialogVariant;
  actions?: AppDialogAction[];
}

interface ProviderTestState {
  providerName: string;
  steps: ProviderTestStepState;
  resultMessage?: string;
}

const createProviderTestSteps = (): ProviderTestStepState => ({
  catalog: 'pending',
  posts: 'pending',
  metadata: 'pending',
  playback: 'pending',
  streams: 'pending',
});

const isSameProvider = (
  left: ProviderExtension | undefined,
  right: ProviderExtension,
) =>
  left?.value === right.value && left.source?.author === right.source?.author;

const providerListKey = (item: ProviderExtension) =>
  (item.source?.author || '') + ':' + item.value;

const readSelectedSources = (): ProviderSource[] => {
  if (typeof extensionStorage.getSelectedProviderSources === 'function') {
    return extensionStorage.getSelectedProviderSources();
  }
  const single = extensionStorage.getProviderSource?.();
  return single ? [single] : [];
};

const readAllSources = (): ProviderSource[] => {
  if (typeof extensionStorage.getProviderSources === 'function') {
    return extensionStorage.getProviderSources();
  }
  const single = extensionStorage.getProviderSource?.();
  return single ? [single] : [];
};

const Extensions = ({navigation, route}: Props) => {
  const isScreenFocused = useIsFocused();
  const backButtonRef = useRef<View>(null);
  const backFocusHandleRef = useRef<number | null>(null);
  const registerBackFocus = useCallback(() => {
    if (!isTV || !isScreenFocused) return;
    const handle = findNodeHandle(backButtonRef.current);
    if (handle) {
      backFocusHandleRef.current = handle;
      useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
    }
  }, [isScreenFocused]);

  useEffect(() => {
    registerBackFocus();
    return () => {
      const store = useTVNavigationStore.getState();
      if (store.activeScreenFocusHandle === backFocusHandleRef.current) {
        store.setActiveScreenFocusHandle(null);
      }
    };
  }, [registerBackFocus]);
  const colors = useM3Colors();
  const floatingTabBarInset = useFloatingTabBarInset();
  const {topInset} = useSettingsTopBlur();
  const primary = colors.primary;
  const activeExtensionProvider = useContentStore(state => state.provider);
  const setActiveExtensionProvider = useContentStore(
    state => state.setProvider,
  );
  const installedProviders = useContentStore(state => state.installedProviders);
  const hideAdultProviders = useNavigationPreferencesStore(state => state.hideAdultProviders);
  const availableProviders = useContentStore(state => state.availableProviders);
  const setInstalledProviders = useContentStore(
    state => state.setInstalledProviders,
  );
  const setAvailableProviders = useContentStore(
    state => state.setAvailableProviders,
  );
  const [installingProvider, setInstallingProvider] = useState<string | null>(
    null,
  );
  const [bulkSource, setBulkSource] = useState<ProviderSource | null>(null);
  const bulkOpenRef = useRef(false);
  const individualInstalls = useRef(0);
  const [updatingProvider, setUpdatingProvider] = useState<string | null>(null);
  const [updateInfos, setUpdateInfos] = useState<UpdateInfo[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [sourceFailures, setSourceFailures] = useState<Record<string, string>>({});
  const refreshRequest = useRef(0);
  const [isAtTop, setIsAtTop] = useState(true);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [providerTest, setProviderTest] = useState<ProviderTestState | null>(
    null,
  );
  const testAbortControllerRef = useRef<AbortController | null>(null);
  const activeTestProviderKeyRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      testAbortControllerRef.current?.abort();
    };
  }, []);
  const [settingsProvider, setSettingsProvider] =
    useState<ProviderExtension | null>(null);
  const [providerTestStatuses, setProviderTestStatuses] = useState<
    Record<string, ProviderTestStatus>
  >({});
  const [selectedSourceAuthors, setSelectedSourceAuthors] = useState<string[]>(
    () => readSelectedSources().map(s => s.author),
  );
  const [allSources, setAllSources] = useState<ProviderSource[]>(() =>
    readAllSources(),
  );
  const [sourcesRevision, setSourcesRevision] = useState(0);
  const [deprecatedKeys, setDeprecatedKeys] = useState<Set<string>>(new Set());
  const showDialog = (
    title: string,
    message: string,
    variant: AppDialogVariant = 'info',
    actions?: AppDialogAction[],
  ) => setDialog({title, message, variant, actions});

  const goBackToSettings = useCallback(() => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.reset({
        index: 0,
        routes: [{name: 'Settings'}],
      });
    }
  }, [navigation]);

  // Register only while this screen is focused. A hidden screen in a
  // mounted tab or stack must not swallow back presses.
  useFocusEffect(
    useCallback(() => {
      const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
        goBackToSettings();
        return true;
      });
      return () => backSub.remove();
    }, [goBackToSettings]),
  );

  // Load providers immediately on component mount (synchronous 0ms load)
  useEffect(() => {
    const initialAuthors = readSelectedSources().map(s => s.author);
    setSelectedSourceAuthors(initialAuthors);
    loadProviders(initialAuthors);

    const initializeExtensions = async () => {
      try {
        await extensionManager.initialize();
        const currentAuthors = readSelectedSources().map(s => s.author);
        loadProviders(currentAuthors);
        await checkForUpdates(false);

        const emptyAuthors = currentAuthors.filter(
          author =>
            author &&
            extensionStorage.getAvailableProviders(author).length === 0,
        );
        if (emptyAuthors.length > 0) {
          await refreshProviders(emptyAuthors, {
            selectedAuthors: currentAuthors,
            force: true,
          });
        }
      } catch (error) {
        console.warn('Background extensions initialization error:', error);
      }
    };

    initializeExtensions();
  }, []);

  const loadProviders = (authors?: string[]) => {
    const targetAuthors =
      authors !== undefined
        ? authors
        : readSelectedSources().map(s => s.author);
    const installed = extensionStorage.getInstalledProviders() || [];

    const combinedAvailable: ProviderExtension[] = [];
    const seenKeys = new Set<string>();
    const deprecated = new Set<string>();

    for (const author of targetAuthors) {
      if (!author) continue;
      const sourceAvailable =
        extensionStorage.getAvailableProviders(author) || [];
      for (const key of deprecatedProviderKeys(sourceAvailable, author)) {
        deprecated.add(key);
      }
      for (const item of sourceAvailable) {
        if (!item || !item.value) continue;
        const key = `${item.source?.author || author}:${item.value}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        combinedAvailable.push(item);
      }
    }

    const targetAuthorSet = new Set(targetAuthors);
    const installedOnlyAuthors = new Set<string>();
    for (const item of installed) {
      const author = item.source?.author;
      if (author && !targetAuthorSet.has(author)) {
        installedOnlyAuthors.add(author);
      }
    }
    for (const author of installedOnlyAuthors) {
      const sourceAvailable =
        extensionStorage.getAvailableProviders(author) || [];
      for (const key of deprecatedProviderKeys(sourceAvailable, author)) {
        deprecated.add(key);
      }
    }

    setInstalledProviders(installed);
    setAvailableProviders(
      combinedAvailable.filter(item => item && !item.disabled),
    );
    // The manifest keeps disabled providers, so an installed one can still be
    // recognised as withdrawn by its author.
    setDeprecatedKeys(deprecated);
    setSelectedSourceAuthors(targetAuthors);
    setAllSources(readAllSources());
    setSourcesRevision(revision => revision + 1);
  };

  const checkForUpdates = async (force = true) => {
    const installed = extensionStorage.getInstalledProviders() || [];
    if (readAllSources().length === 0 && installed.length === 0) {
      setUpdateInfos([]);
      return;
    }

    try {
      const updates = await updateProvidersService.checkForUpdatesManual(force);
      setUpdateInfos(updates);
    } catch (error) {
      console.error('Error checking for updates:', error);
    }
  };

  const handleUpdateProvider = async (provider: ProviderExtension) => {
    if (bulkOpenRef.current) return;
    if (!provider || !provider.value) {
      showDialog('Error', 'Invalid provider data', 'error');
      return;
    }

    if (settingsStorage.isHapticFeedbackEnabled()) {
      ReactNativeHapticFeedback.trigger('effectClick', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }

    const providerKey = `${provider.source?.author || ''}:${provider.value}`;
    setUpdatingProvider(providerKey);
    try {
      const success = await updateProvidersService.updateProvider(provider, {throwOnError: true});
      if (success) {
        loadProviders();
        await checkForUpdates();

        // Update the active provider if it was the one being updated
        if (
          activeExtensionProvider?.value === provider.value &&
          activeExtensionProvider?.source?.author === provider.source?.author
        ) {
          setActiveExtensionProvider(provider);
        }
      } else {
        showDialog(
          'Error',
          'Failed to update provider. Please try again.',
          'error',
        );
      }
    } catch (error) {
      console.error('Update error:', error);
      showDialog(
        'Error',
        error instanceof Error
          ? error.message
          : 'Failed to update provider. Please try again.',
        'error',
      );
    } finally {
      setUpdatingProvider(null);
    }
  };

  const handleInstallProvider = async (provider: ProviderExtension) => {
    if (bulkOpenRef.current) return;
    if (!provider || !provider.value) {
      showDialog('Error', 'Invalid provider data', 'error');
      return;
    }

    if (settingsStorage.isHapticFeedbackEnabled()) {
      ReactNativeHapticFeedback.trigger('effectClick', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }

    const providerKey = `${provider.source?.author || ''}:${provider.value}`;
    individualInstalls.current += 1;
    setInstallingProvider(providerKey);
    try {
      await extensionManager.installProvider(provider);
      loadProviders();

      const refreshedInstalledProviders =
        extensionStorage.getInstalledProviders() || [];
      setInstalledProviders(refreshedInstalledProviders);

      // Keep the current provider active. Switching here can immediately run
      // newly downloaded provider code in mounted screens and block the UI.
      // Read after the download so concurrent installs cannot act on a stale
      // provider captured when their handlers started.
      const currentProvider = useContentStore.getState().provider;
      const currentProviderIsInstalled = refreshedInstalledProviders.some(
        installedProvider => isSameProvider(installedProvider, currentProvider),
      );
      const installedSameValueFromAnotherSource =
        currentProvider?.value === provider.value &&
        currentProvider.source?.author !== provider.source?.author;

      if (
        canBrowseProviderOnHome(provider) &&
        (!currentProvider?.value ||
          !currentProviderIsInstalled ||
          installedSameValueFromAnotherSource)
      ) {
        setActiveExtensionProvider(provider);
      }
    } catch (error) {
      console.error('Installation error:', error);
      showDialog(
        'Error',
        error instanceof Error
          ? error.message
          : 'Failed to install provider. Please try again.',
        'error',
      );
    } finally {
      individualInstalls.current -= 1;
      setInstallingProvider(null);
    }
  };
  const performUninstallProvider = (provider: ProviderExtension) => {
    extensionStorage.uninstallProvider(
      provider.value,
      provider.source?.author,
    );
    loadProviders();
    setInstalledProviders(
      extensionStorage.getInstalledProviders() || [],
    );

    if (
      activeExtensionProvider?.value === provider?.value &&
      activeExtensionProvider?.source?.author ===
        provider?.source?.author
    ) {
      const fallbackHomeProvider = extensionStorage
        .getInstalledProviders()
        .find(canBrowseProviderOnHome);
      setActiveExtensionProvider(
        fallbackHomeProvider || {
          value: '',
          display_name: '',
          source: {author: '', url: ''},
          type: 'global',
          version: '',
          icon: '',
          disabled: false,
          installed: false,
        },
      );
    }
  };

  const handleUninstallProvider = (provider: ProviderExtension) => {
    if (!provider || !provider.value) {
      showDialog('Error', 'Invalid provider data', 'error');
      return;
    }

    showDialog(
      'Uninstall Provider',
      `Are you sure you want to uninstall ${
        provider.display_name || 'this provider'
      }?`,
      'warning',
      [
        {label: 'Cancel'},
        {
          label: 'Uninstall',
          variant: 'destructive',
          testID: `confirm-uninstall-${provider.value}`,
          onPress: () => performUninstallProvider(provider),
        },
      ],
    );
  };
  const handleSetActiveProvider = (provider: ProviderExtension) => {
    if (!provider || !provider.value) {
      showDialog('Error', 'Invalid provider data', 'error');
      return;
    }

    if (settingsStorage.isHapticFeedbackEnabled()) {
      ReactNativeHapticFeedback.trigger('effectClick', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }
    if (!canBrowseProviderOnHome(provider)) {
      return;
    }
    setActiveExtensionProvider(provider);
  };

  const handleCloseProviderTest = useCallback(() => {
    if (testAbortControllerRef.current) {
      testAbortControllerRef.current.abort();
      testAbortControllerRef.current = null;
    }
    if (activeTestProviderKeyRef.current) {
      const key = activeTestProviderKeyRef.current;
      setProviderTestStatuses(current => {
        if (current[key] === 'testing') {
          const next = {...current};
          delete next[key];
          return next;
        }
        return current;
      });
      activeTestProviderKeyRef.current = null;
    }
    setProviderTest(null);
  }, []);

  const handleTestProvider = async (provider: ProviderExtension) => {
    testAbortControllerRef.current?.abort();
    const controller = new AbortController();
    testAbortControllerRef.current = controller;

    const providerKey = `${provider.source?.author || ''}:${provider.value}`;
    activeTestProviderKeyRef.current = providerKey;
    setProviderTestStatuses(current => ({
      ...current,
      [providerKey]: 'testing',
    }));
    setProviderTest({
      providerName: provider.display_name,
      steps: createProviderTestSteps(),
    });
    const handleProgress = (progress: ProviderDiagnosticProgress) => {
      if (controller.signal.aborted) return;
      setProviderTest(current =>
        current
          ? {
              ...current,
              steps: {
                ...current.steps,
                [progress.stage]: progress.status,
              },
              resultMessage:
                progress.status === 'failed'
                  ? progress.detail
                  : current.resultMessage,
            }
          : current,
      );
    };
    try {
      const catalogOnly = isCatalogOnlyProvider(provider);
      const searchOnly = !hasProviderCapability(provider, 'catalog');
      const result = catalogOnly || searchOnly
        ? await testProvider(provider.value, handleProgress, controller.signal, {
            catalogOnly, searchOnly,
          })
        : await testProvider(provider.value, handleProgress, controller.signal);
      if (controller.signal.aborted) return;
      const playableTitle =
        result.episode?.title || result.directLink?.title || 'Direct stream';
      setProviderTest(current =>
        current
          ? {
              ...current,
              resultMessage: catalogOnly
                ? [
                    `Provider: ${provider.display_name} (Catalog)`,
                    `Catalog: ${result.catalog.title}`,
                    `List: ${result.post.title}`,
                  ].join('\n')
                : [
                    `Provider: ${provider.display_name}`,
                    `Catalog: ${result.catalog.title}`,
                    `List: ${result.post.title}`,
                    `Metadata: ${result.metadata?.title || 'OK'}`,
                    `Playback: ${playableTitle}`,
                    `Streams: ${result.streams.length}`,
                  ].join('\n'),
            }
          : current,
      );
      setProviderTestStatuses(current => ({
        ...current,
        [providerKey]: 'working',
      }));
    } catch (error) {
      if (controller.signal.aborted) return;
      const stage =
        error instanceof ProviderDiagnosticError ? error.stage : 'unknown';
      const message = error instanceof Error ? error.message : String(error);
      setProviderTest(current =>
        current
          ? {
              ...current,
              resultMessage: `Stage: ${stage}\n${message}`,
            }
          : current,
      );
      setProviderTestStatuses(current => ({
        ...current,
        [providerKey]: 'failed',
      }));
    } finally {
      if (testAbortControllerRef.current === controller) {
        testAbortControllerRef.current = null;
        activeTestProviderKeyRef.current = null;
      }
    }
  };

  const refreshProviders = async (
    authorsToRefresh?: string[],
    options?: {selectedAuthors?: string[]; force?: boolean},
  ) => {
    const request = ++refreshRequest.current;
    const finalSelectedAuthors =
      options?.selectedAuthors ?? readSelectedSources().map(s => s.author);
    const latest = () => request === refreshRequest.current;
    const requestedAuthors =
      authorsToRefresh !== undefined ? authorsToRefresh : finalSelectedAuthors;
    const force = options?.force ?? true;

    const allStoredSources = readAllSources();
    const sourceByAuthor = new Map(
      allStoredSources.map(item => [item.author, item]),
    );
    const targetSources = requestedAuthors
      .map(author => sourceByAuthor.get(author))
      .filter((item): item is ProviderSource => Boolean(item));

    if (targetSources.length === 0) {
      setRefreshing(false);
      loadProviders(finalSelectedAuthors);
      return;
    }

    const sourcesToFetch = force
      ? targetSources
      : targetSources.filter(source => {
          const hasCached =
            extensionStorage.getAvailableProviders(source.author).length > 0;
          if (!hasCached) {
            return true;
          }
          if (isLocalFileSourceUrl(source.url)) {
            return false;
          }
          return (
            extensionStorage.isManifestCacheExpired?.(source.author) ?? true
          );
        });

    if (sourcesToFetch.length === 0) {
      setRefreshing(false);
      loadProviders(finalSelectedAuthors);
      await checkForUpdates(false);
      return;
    }

    setRefreshing(true);
    setSourceFailures(previous => {
      const next = {...previous};
      for (const source of sourcesToFetch) delete next[source.author];
      return next;
    });
    try {
      const results = await Promise.allSettled(
        sourcesToFetch.map(source =>
          extensionManager.fetchManifest(source, force),
        ),
      );

      if (!latest()) return;
      // Use current selection after the asynchronous fetch, since another
      // source may have been selected while the former fetch was in flight.
      loadProviders(readSelectedSources().map(s => s.author));
      await checkForUpdates(force);
      if (!latest()) return;

      const failures = results
        .map((result, index) =>
          result.status === 'rejected'
            ? {source: sourcesToFetch[index], reason: result.reason}
            : null,
        )
        .filter(
          (entry): entry is {source: ProviderSource; reason: unknown} =>
            entry !== null,
        );

      if (failures.length > 0) {
        setSourceFailures(previous => {
          const next = {...previous};
          for (const {source, reason} of failures)
            next[source.author] = reason instanceof Error ? reason.message :
              'Failed to refresh providers list. Please check your internet connection.';
          return next;
        });
        // A multi-source refresh also needs a summary identifying each failed
        // source. Retry remains available on the corresponding inline row.
        if (sourcesToFetch.length > 1) {
          const summary = failures.map(({source, reason}) =>
            `${getProviderSourceDisplayName(source)}: ${reason instanceof Error ? reason.message : 'Failed to refresh providers list.'}`
          ).join('\n');
          showDialog('Error', summary, 'error');
        }
      }
    } catch (error) {
      console.error('Refresh error:', error);
      if (!latest()) return;
      showDialog(
        'Error',
        error instanceof Error
          ? error.message
          : 'Failed to refresh providers list. Please check your internet connection.',
        'error',
      );
    } finally {
      setTimeout(() => {
        if (latest()) setRefreshing(false);
      }, 50);
    }
  };

  const handleScroll = useCallback((event: any) => {
    const offsetY = event.nativeEvent?.contentOffset?.y ?? 0;
    setIsAtTop(offsetY <= 0);
  }, []);

  const handleRefresh = async () => {
    await refreshProviders(selectedSourceAuthors, {
      selectedAuthors: selectedSourceAuthors,
      force: true,
    });
  };
  const currentData = useMemo(() => {
    const allProviders = [
      ...(availableProviders || []),
      ...(installedProviders || []),
    ].filter(item => item && item.value);

    const providersMap = new Map<string, ProviderExtension>();
    for (const item of allProviders) {
      const key = `${item.source?.author || ''}:${item.value}`;
      const existing = providersMap.get(key);
      providersMap.set(key, {
        ...(existing || {}),
        ...item,
        hasSettings: Boolean(item.hasSettings || existing?.hasSettings),
        adult: existing?.adult ?? item.adult,
      });
    }

    return Array.from(providersMap.values()).filter(item => isProviderVisible(item, hideAdultProviders));
  }, [availableProviders, hideAdultProviders, installedProviders]);

  // Each batch is scoped to one selected source. Multiple displayed sources
  // must never silently mix provider code, or resolve duplicate IDs ambiguously.
  const bulkChoices = readSelectedSources().map(source => ({
    source,
    count: bulkInstallCandidates(availableProviders, installedProviders, source, hideAdultProviders).length,
  })).filter(choice => choice.count > 0);
  const openBulk = (source: ProviderSource) => {
    if (bulkOpenRef.current || individualInstalls.current || refreshing || updatingProvider) return;
    bulkOpenRef.current = true;
    setBulkSource({...source});
  };
  const installedKeys = useMemo(
    () => new Set(installedProviders.map(providerListKey)),
    [installedProviders],
  );
  const updatesByKey = useMemo(
    () => new Map(updateInfos.map(info => [providerListKey(info.provider), info])),
    [updateInfos],
  );
  const sourceLabelByAuthor = useMemo(() => {
    const map = new Map<string, string>();
    for (const source of allSources) {
      map.set(source.author, getProviderSourceDisplayName(source));
    }
    return map;
  }, [allSources]);

  const renderProviderCard = useCallback(
    ({item}: {item: ProviderExtension}) => {
      if (!item || !item.value) {
        return null;
      }
      const itemKey = `${item.source?.author || ''}:${item.value}`;
      const isActive =
        activeExtensionProvider?.value === item.value &&
        activeExtensionProvider?.source?.author === item.source?.author;
      const isInstalled = installedKeys.has(itemKey);
      const isInstalling = installingProvider === itemKey;
      const isUpdating = updatingProvider === itemKey;
      const updateInfo = updatesByKey.get(itemKey);
      const hasUpdate = updateInfo?.hasUpdate || false;

      return (
        <ProviderCard
          provider={item}
          itemKey={itemKey}
          sourceLabel={
            item.source?.author
              ? sourceLabelByAuthor.get(item.source.author) ||
                item.source.author
              : item.source?.url
          }
          installed={isInstalled}
          active={isActive}
          installing={isInstalling}
          updating={isUpdating}
          testStatus={providerTestStatuses[itemKey] || 'untested'}
          hasUpdate={hasUpdate}
          hasSettings={item.hasSettings}
          deprecated={isInstalled && deprecatedKeys.has(itemKey)}
          onDeprecatedPress={() =>
            showDialog(
              'Provider removed by its author',
              `${
                item.display_name || 'This provider'
              } was withdrawn by its author and is no longer listed. It still works from the installed copy, but it will not receive fixes or updates. Uninstalling it is recommended.`,
              'warning',
              [
                {label: 'Keep', variant: 'default'},
                {
                  label: 'Uninstall',
                  variant: 'destructive',
                  testID: `deprecated-uninstall-${item.value}`,
                  onPress: () => performUninstallProvider(item),
                },
              ],
            )
          }
          primary={primary}
          onActivate={() => handleSetActiveProvider(item)}
          onInstall={() => handleInstallProvider(item)}
          onUpdate={() =>
            updateInfo && handleUpdateProvider(updateInfo.provider)
          }
          onTest={() => handleTestProvider(item)}
          onUninstall={() => handleUninstallProvider(item)}
          onOpenSettings={() => setSettingsProvider(item)}
        />
      );
    },
    [
      activeExtensionProvider,
      installedKeys,
      installingProvider,
      updatingProvider,
      updatesByKey,
      providerTestStatuses,
      deprecatedKeys,
      sourceLabelByAuthor,
      primary,
    ],
  );

  const emptySubtitle =
    allSources.length > 0 && selectedSourceAuthors.length === 0
      ? 'Select at least one provider source to view available providers'
      : 'Add or refresh a source to check for available providers';

  return (
    <TVFocusGuide autoFocus={true} trapFocusRight={true} trapFocusDown={true} style={{flex: 1}}>
      <View style={{flex: 1, height: '100%', width: '100%', backgroundColor: colors.background, paddingTop: isTV ? 40 : 20 + topInset}}>

        <View className="flex-row items-center justify-between px-4 pb-4 pt-2">
          <TVFocusable
            ref={backButtonRef}
            onLayout={registerBackFocus}
            onFocus={registerBackFocus}
            hasTVPreferredFocus={isTV}
            accessibilityRole="button"
            accessibilityLabel="Back to settings"
            onPress={goBackToSettings}
            borderRadius={16}
            focusScale={1.12}
            style={{
              height: 48,
              width: 48,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surfaceContainerHigh,
              borderRadius: 16,
            }}>
            <FontAwesome6 name="arrow-left" size={20} color={colors.onSurface} />
          </TVFocusable>
          <View className="mx-4 flex-1">
            <CopperSettingsHeading index="04" label="SOURCES" title="Provider Manager"
              description="Install, update, and test providers" />
        </View>
        <TVFocusable
          accessibilityRole="button"
          accessibilityLabel="Refresh providers"
          onPress={handleRefresh}
          borderRadius={16}
          focusScale={1.12}
          style={{
            height: 48,
            width: 48,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surfaceContainerHigh,
            borderRadius: 16,
          }}>
          <MaterialCommunityIcons
            name="refresh"
            size={22}
            color={colors.primary}
          />
        </TVFocusable>
      </View>
      <ProviderSourceManager
        visible
        primary={primary}
        sourcesRevision={sourcesRevision}
        pendingSource={route.params?.addSource}
        pendingSourceRequestId={route.params?.requestId}
        onSourceChanged={async (
          sources: ProviderSource[],
          options?: {
            skipRefresh?: boolean;
            refreshAuthors?: string[];
            forceRefresh?: boolean;
            clearedProviderValues?: string[];
            autoInstalledProvider?: ProviderExtension;
          },
        ) => {
          for (const value of options?.clearedProviderValues || []) {
            providerManager.clearProviderState(value);
          }
          const nextAuthors = sources.map(item => item.author);
          // Invalidate stale refresh UI before changing selected sources.
          refreshRequest.current += 1;
          setRefreshing(false);
          setSourceFailures({});
          loadProviders(nextAuthors);
          if (options?.autoInstalledProvider) {
            const installed = extensionStorage.getInstalledProviders() || [];
            const current = useContentStore.getState().provider;
            const currentIsInstalled = installed.some(item =>
              isSameProvider(item, current),
            );
            if (
              canBrowseProviderOnHome(options.autoInstalledProvider) &&
              (!current?.value || !currentIsInstalled)
            ) {
              setActiveExtensionProvider(options.autoInstalledProvider);
            }
          }
          if (!options?.skipRefresh) {
            await refreshProviders(options?.refreshAuthors ?? nextAuthors, {
              selectedAuthors: nextAuthors,
              force: options?.forceRefresh ?? true,
            });
          }
        }}
      />

      {selectedSourceAuthors.filter(author => sourceFailures[author]).map(author => (
        <TVFocusable key={author} accessibilityRole="button"
          accessibilityLabel={selectedSourceAuthors.length === 1 ? 'Retry loading the current provider source' :
            `Retry loading source ${sourceLabelByAuthor.get(author) || author}`}
          onPress={() => refreshProviders([author], {force: true})} borderRadius={5}
          style={{alignItems: 'center', flexDirection: 'row', gap: 12,
            marginTop: 12, marginHorizontal: 20, minHeight: 50, padding: 12,
            backgroundColor: colors.errorContainer, borderRadius: 5}}>
          <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colors.onErrorContainer} />
          <View style={{flex: 1}} accessibilityLiveRegion="polite">
            <AppText role="labelLargeEmphasized" style={{color: colors.onErrorContainer}}>
              Couldn't load {sourceLabelByAuthor.get(author) || author}
            </AppText>
            <AppText role="bodySmall" numberOfLines={2} style={{color: colors.onErrorContainer}}>
              {sourceFailures[author]}
            </AppText>
          </View>
          <AppText role="labelMediumEmphasized" style={{color: colors.onErrorContainer}}>Retry</AppText>
        </TVFocusable>
      ))}
      <View className="mb-1 mt-6 flex-row items-center justify-between px-5">
        <AppText role="titleLargeEmphasized" className="text-m3-on-background">
          Available providers
        </AppText>
        <View
          className="min-w-9 items-center px-2.5 py-1.5"
          style={{
            backgroundColor: colors.secondaryContainer,
            borderRadius: 14,
          }}>
          <AppText
            role="labelMediumEmphasized"
            style={{color: colors.onSecondaryContainer}}>
            {currentData.length}
          </AppText>
        </View>
      </View>

      {bulkChoices.map(({source, count}, index) => (
        <TVFocusable
          key={source.author}
          testID={index === 0 ? 'open-bulk-provider-install' : `open-bulk-provider-install-${source.author}`}
          accessibilityRole="button"
          accessibilityLabel={bulkChoices.length === 1 ? 'Bulk install providers' : `Bulk install providers from ${getProviderSourceDisplayName(source)}`}
          disabled={!!installingProvider || !!updatingProvider || refreshing}
          onPress={() => openBulk(source)}
          borderRadius={5}
          style={{marginTop: 8, marginHorizontal: 20, minHeight: 48, paddingHorizontal: 14,
            flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 5,
            backgroundColor: colors.surfaceContainerHigh}}>
          <MaterialCommunityIcons name="checkbox-multiple-marked-outline" size={22} color={primary} />
          <AppText role="labelLargeEmphasized" style={{color: colors.onSurface, flex: 1}}>
            {bulkChoices.length === 1 ? 'Select providers to install' : `Install from ${getProviderSourceDisplayName(source)}`}
          </AppText>
          <AppText role="labelMediumEmphasized" style={{color: primary}}>{count}</AppText>
        </TVFocusable>
      ))}
      {bulkSource && <BulkProviderInstaller source={bulkSource} available={availableProviders}
        installed={installedProviders} onChanged={() => loadProviders()}
        onClose={() => {bulkOpenRef.current = false; setBulkSource(null); loadProviders();}} />}
      {/* Keep all TV focus targets attached; window phone cards. */}
      {isTV ? (
<ScrollView
        focusable={false}
        accessible={false}
        style={{flex: 1, marginTop: 12}}
        contentContainerStyle={{paddingBottom: 48 + floatingTabBarInset}}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[primary]}
            tintColor={primary}
            progressBackgroundColor={colors.surfaceContainerHigh}
            enabled={isAtTop || refreshing}
          />
        }>
        {currentData.length === 0 ? (
          <View className="flex-1 justify-center items-center py-20">
            <MaterialCommunityIcons
              name="package-variant"
              size={64}
              color={colors.onSecondaryContainer}
            />
            <AppText
              role="titleLargeEmphasized"
              className="mt-4 text-m3-on-surface">
              No providers available
            </AppText>
            <AppText
              role="bodyMedium"
              className="mt-2 px-8 text-center text-m3-on-surface-variant">
              {emptySubtitle}
            </AppText>
          </View>
        ) : (
          currentData.map((item, index) => (
            <View
              key={`${item?.source?.author || 'none'}:${item?.value || index}`}>
              {renderProviderCard({item})}
            </View>
          ))
        )}
      </ScrollView>
      ) : (
      <FlatList
        style={{flex: 1, marginTop: 12}}
        contentContainerStyle={{paddingBottom: 48 + floatingTabBarInset}}
        data={currentData}
        keyExtractor={providerListKey}
        renderItem={renderProviderCard}
        initialNumToRender={3}
        maxToRenderPerBatch={2}
        windowSize={5}
        updateCellsBatchingPeriod={32}
        onScroll={handleScroll}
        scrollEventThrottle={32}
        ListEmptyComponent={<View className="flex-1 justify-center items-center py-20">
            <MaterialCommunityIcons
              name="package-variant"
              size={64}
              color={colors.onSecondaryContainer}
            />
            <AppText
              role="titleLargeEmphasized"
              className="mt-4 text-m3-on-surface">
              No providers available
            </AppText>
            <AppText
              role="bodyMedium"
              className="mt-2 px-8 text-center text-m3-on-surface-variant">
              {emptySubtitle}
            </AppText>
          </View>}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[primary]}
            tintColor={primary}
            progressBackgroundColor={colors.surfaceContainerHigh}
            enabled={isAtTop || refreshing}
          />
        }
      />
      )}
      <AppDialog
        visible={dialog !== null}
        title={dialog?.title || ''}
        message={dialog?.message || ''}
        primary={primary}
        variant={dialog?.variant}
        actions={dialog?.actions}
        onDismiss={() => setDialog(null)}
      />
      <ProviderTestProgressDialog
        visible={providerTest !== null}
        providerName={providerTest?.providerName || ''}
        steps={providerTest?.steps || createProviderTestSteps()}
        resultMessage={providerTest?.resultMessage}
        primary={primary}
        onClose={handleCloseProviderTest}
      />
      <ProviderSettingsModal
        visible={settingsProvider !== null}
        provider={settingsProvider}
        onClose={() => setSettingsProvider(null)}
      />
    </View>
  </TVFocusGuide>
  );
};

export default Extensions;
