import {jest, describe, it, expect} from '@jest/globals';

jest.mock('react-native', () => ({
  Platform: {OS:'android'},
  AppState: {currentState:'active'},
  NativeModules: {
    RevaUpdate: {
      supportedAbis: jest.fn(async () => ['arm64-v8a']),
      download: jest.fn(async () => {}),
      installPreparedUpdate: jest.fn(async () => 'permissionRequired'),
      cancelDownload: jest.fn(),
    },
  },
  NativeEventEmitter: jest.fn().mockImplementation(() => ({addListener: jest.fn(() => ({remove: jest.fn()}))})),
}));
jest.mock('expo-application', () => ({nativeApplicationVersion:'5.8.1'}));
jest.mock('../src/lib/appBuildConfig', () => ({isPlayStoreBuild: () => false}));
jest.mock('../src/lib/storage/StorageService', () => ({mainStorage: {
  getBool: jest.fn(() => true), getNumber: jest.fn(), getString: jest.fn(),
  setString: jest.fn(), setNumber: jest.fn(), setBool: jest.fn(), delete: jest.fn(),
}}));
jest.mock('../src/platform/feedback', () => ({Toast: {show: jest.fn(),SHORT:0}}));

import {NativeModules} from 'react-native';
import {checkRevaUpdate} from '../src/lib/services/revaAppUpdate';
import {REVA_RELEASE_API} from '../src/lib/services/revaRelease';
import useAppDialogStore from '../src/lib/zustand/appDialogStore';

describe('Reva update confirmation sequence', () => {
  it('checks and waits for Download and Install separately, then hands off permission and installer', async () => {
    const fetchBefore = global.fetch;
    const digest = 'eeb4e9dbc0311824a33fa0ca2138b705eebe50a8b475038b1efb150eaa0ffcf9';
    const url = 'https://github.com/Rakeshsah-dev/Reva/releases/download/v5.8.2/Reva-Copper-Cinema-5.8.2-arm64.apk';
    const update = {
      tag_name: 'v5.8.2', draft: false, prerelease: false, assets: [{
        name:'Reva-Copper-Cinema-5.8.2-arm64.apk', state:'uploaded', browser_download_url:url,
        size:61_783_798, digest:'sha256:'+digest,
      }],
    };
    let completeDownload!: () => void;
    const native = NativeModules.RevaUpdate;
    native.download.mockImplementationOnce(() => new Promise<void>(resolve => {completeDownload = resolve;}));
    native.installPreparedUpdate.mockResolvedValueOnce('permissionRequired').mockResolvedValueOnce('installerOpened');
    global.fetch = jest.fn(async () => ({
      ok:true, url:REVA_RELEASE_API, text:async () => JSON.stringify(update),
    } as Response)) as unknown as typeof fetch;
    const current = () => useAppDialogStore.getState().dialog!;
    const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };
    try {
      await checkRevaUpdate({manual:true});
      expect(current().title).toBe('Reva 5.8.2 available');
      expect(native.download).not.toHaveBeenCalled();
      expect(native.installPreparedUpdate).not.toHaveBeenCalled();
      current().actions!.find(action => action.label === 'Download')!.onPress!();
      expect(current().title).toBe('Downloading Reva update');
      expect(native.download).toHaveBeenCalledWith(url,'5.8.2',digest,61_783_798);
      expect(native.installPreparedUpdate).not.toHaveBeenCalled();
      completeDownload();
      await flush();
      expect(current().title).toBe('Verified Reva update ready');
      expect(native.installPreparedUpdate).not.toHaveBeenCalled();
      current().actions!.find(action => action.label === 'Install')!.onPress!();
      await flush();
      expect(current().title).toBe('Allow app installation');
      expect(native.installPreparedUpdate).toHaveBeenCalledTimes(1);
      current().actions!.find(action => action.label === 'Install again')!.onPress!();
      await flush();
      expect(native.installPreparedUpdate).toHaveBeenCalledTimes(2);
      expect(useAppDialogStore.getState().dialog).toBeUndefined();
    } finally {
      global.fetch = fetchBefore;
      useAppDialogStore.getState().dismissDialog();
    }
  });
});
