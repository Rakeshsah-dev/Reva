import {useEffect} from 'react';
import {AppState, NativeEventEmitter, NativeModules, Platform} from 'react-native';
import * as Application from 'expo-application';
import {isPlayStoreBuild} from '../appBuildConfig';
import {scheduleWhenIdle} from '../performance/idleWork';
import {mainStorage} from '../storage/StorageService';
import {Toast} from '../../platform/feedback';
import useAppDialogStore, {showAppDialog, type GlobalAppDialog} from '../zustand/appDialogStore';
import {REVA_RELEASE_API, selectRevaRelease, type RevaRelease} from './revaRelease';

interface RevaUpdateNative {
  addListener(eventName: string): void;
  removeListeners(count: number): void;
  supportedAbis(): Promise<string[]>;
  download(url: string, version: string, digest: string, bytes: number): Promise<void>;
  cancelDownload(): void;
  installPreparedUpdate(): Promise<'permissionRequired' | 'installerOpened'>;
}

const native = NativeModules.RevaUpdate as RevaUpdateNative | undefined;
const POPUP_KEY = 'revaUpdatePopupEnabled';
const LAST_CHECK_KEY = 'revaUpdateLastCheck';
const REMIND_KEY = 'revaUpdateRemindedVersion';
const AUTO_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000;
let checking = false;
let downloading = false;
let installing = false;
let prepared: RevaRelease | undefined;

export const isRevaUpdaterAvailable = () =>
  Platform.OS === 'android' && !isPlayStoreBuild() && !!native;
export const getRevaUpdatePopupEnabled = () => mainStorage.getBool(POPUP_KEY, true);
export const setRevaUpdatePopupEnabled = (enabled: boolean) => {
  mainStorage.setBool(POPUP_KEY, enabled);
  if (enabled) mainStorage.delete(LAST_CHECK_KEY);
};

const activeDialog = () => useAppDialogStore.getState().dialog;
const toast = (text: string) => Toast.show(text, Toast.SHORT);
const safeError = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message.slice(0, 240) : fallback;
const prettyMB = (bytes: number) => (bytes / 1_000_000).toFixed(1);

function showReady(release: RevaRelease, permission = false) {
  showAppDialog({
    title: permission ? 'Allow app installation' : 'Verified Reva update ready',
    message: permission
      ? 'Allow installation from Reva in Android Settings, then return here and tap Install again. Android will still ask you to confirm the update.'
      : `Reva ${release.version} passed checksum and signing checks. Android will ask you to confirm installation. Your app data stays in place.`,
    actions: [
      {label: 'Later'},
      {label: permission ? 'Install again' : 'Install', variant: 'primary',
        dismissOnPress: false, onPress: () => { void installUpdate(release); }},
    ],
  });
}

async function installUpdate(release: RevaRelease) {
  if (!native || installing || downloading || prepared !== release) return;
  installing = true;
  const dialog: GlobalAppDialog = {
    title: 'Verifying update',
    message: 'Checking the private APK before opening the Android installer.',
    progress: null,
    actions: [],
  };
  showAppDialog(dialog);
  try {
    const result = await native.installPreparedUpdate();
    if (activeDialog() !== dialog) return;
    if (result === 'permissionRequired') showReady(release, true);
    else {
      useAppDialogStore.getState().dismissDialog();
      toast('Confirm installation in Android.');
    }
  } catch (error) {
    // A verification failure invalidates the prepared file. Other errors can
    // be retried from Settings; downloading again is always safe.
    prepared = undefined;
    if (activeDialog() === dialog) showAppDialog({
      title: 'Unable to install update',
      message: safeError(error, 'Check for updates and download again.'),
      variant: 'error', actions: [{label: 'Close'}],
    });
  } finally {
    installing = false;
  }
}

async function downloadUpdate(release: RevaRelease) {
  if (!native || downloading || installing) return;
  if (prepared?.asset.digest === release.asset.digest) {
    showReady(prepared);
    return;
  }
  downloading = true;
  prepared = undefined;
  let cancelled = false;
  const cancel = () => {
    if (!cancelled) {
      cancelled = true;
      native.cancelDownload();
    }
  };
  let owned: GlobalAppDialog = {
    title: 'Downloading Reva update',
    message: `0% · ${prettyMB(release.asset.bytes)} MB`,
    progress: 0,
    actions: [{label: 'Cancel', onPress: cancel}],
    onDismiss: cancel,
  };
  showAppDialog(owned);
  const listener = new NativeEventEmitter(native).addListener(
    'RevaUpdateProgress', (event: {received: number; total: number}) => {
      if (cancelled || activeDialog() !== owned || !Number.isFinite(event.received) ||
          event.total !== release.asset.bytes) return;
      const progress = Math.max(0, Math.min(1, event.received / event.total));
      owned = {...owned, message: progress >= 1 ? 'Checking APK checksum and signing certificate…'
        : `${Math.round(progress * 100)}% · ${prettyMB(event.received)} of ${prettyMB(event.total)} MB`,
      progress};
      showAppDialog(owned);
    },
  );
  try {
    const {url, bytes, digest} = release.asset;
    await native.download(url, release.version, digest, bytes);
    if (cancelled) return;
    prepared = release;
    if (activeDialog() === owned) showReady(release);
    else toast('Update ready. Open Settings → About → Check for updates to install.');
  } catch (error) {
    if (!cancelled && activeDialog() === owned) showAppDialog({
      title: 'Update download failed',
      message: safeError(error, 'Check your connection and try again. No update was installed.'),
      variant: 'error', actions: [{label: 'Close'}],
    });
  } finally {
    listener.remove();
    downloading = false;
  }
}

export async function checkRevaUpdate(options: {manual: boolean; canPrompt?: () => boolean}) {
  if (!isRevaUpdaterAvailable() || !native) return;
  if (checking || downloading || installing) {
    if (options.manual) toast('An update check or download is already running.');
    return;
  }
  if (options.manual && prepared) {
    showReady(prepared);
    return;
  }
  if (!options.manual) {
    if (!getRevaUpdatePopupEnabled() || !options.canPrompt?.() ||
        AppState.currentState !== 'active' || activeDialog()) return;
    const last = mainStorage.getNumber(LAST_CHECK_KEY);
    if (last && Date.now() >= last && Date.now() - last < AUTO_CHECK_INTERVAL_MS) return;
    // Throttle unsuccessful/offline checks too. A user-triggered check is always allowed.
    mainStorage.setNumber(LAST_CHECK_KEY, Date.now());
  }
  checking = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const abis = await native.supportedAbis();
    const response = await fetch(REVA_RELEASE_API, {
      headers: {Accept: 'application/vnd.github+json'},
      signal: controller.signal,
      redirect: 'error',
    });
    if (!response.ok || (response.url && response.url !== REVA_RELEASE_API)) {
      throw new Error('Could not reach Reva’s official GitHub releases.');
    }
    const body = await response.text();
    if (body.length > 512_000) throw new Error('Unexpected release response.');
    const decision = selectRevaRelease(JSON.parse(body), Application.nativeApplicationVersion || '', abis);
    if (decision.kind === 'current') {
      mainStorage.setNumber(LAST_CHECK_KEY, Date.now());
      if (options.manual) toast('You are running the latest Reva release.');
      return;
    }
    if (decision.kind === 'unavailable') {
      if (options.manual) toast('No compatible, verifiable stable update is available.');
      return;
    }
    const {release} = decision;
    if (!options.manual) {
      if (activeDialog() || !getRevaUpdatePopupEnabled() || !options.canPrompt?.() ||
          AppState.currentState !== 'active') return;
      if (mainStorage.getString(REMIND_KEY) === release.version) {
        mainStorage.setNumber(LAST_CHECK_KEY, Date.now());
        return;
      }
      mainStorage.setString(REMIND_KEY, release.version);
    }
    // Never render release notes as executable markup or show an external link.
    mainStorage.setNumber(LAST_CHECK_KEY, Date.now());
    showAppDialog({
      title: `Reva ${release.version} available`,
      message: `A new stable ${release.asset.variant} release is available (${prettyMB(release.asset.bytes)} MB). Download inside Reva, verify its signature and choose whether to install. You can also keep using your current version.`,
      actions: [
        {label: 'Later'},
        {label: 'Download', variant: 'primary', dismissOnPress: false,
          onPress: () => { void downloadUpdate(release); }},
      ],
    });
  } catch {
    if (options.manual) toast('Could not check for updates. Try again later.');
  } finally {
    checking = false;
    clearTimeout(timeout);
  }
}

/** Delayed, non-blocking launch check. Never interrupts playback or another dialog. */
export function useRevaStartupUpdate(canPrompt: () => boolean) {
  useEffect(() => {
    if (!isRevaUpdaterAvailable()) return;
    return scheduleWhenIdle(signal => checkRevaUpdate({
      manual: false,
      canPrompt: () => !signal.aborted && canPrompt(),
    }), 15_000);
    // Navigation readiness is queried at execution time, not a render dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
