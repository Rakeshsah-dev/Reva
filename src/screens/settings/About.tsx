import CopperSettingsHeading from './components/CopperSettingsHeading';
import React, {useState, useCallback} from 'react';
import {View, Linking, BackHandler, Platform} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import * as Application from 'expo-application';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {Toast} from '../../platform/feedback';
import {SettingsSearchScrollView} from '../../components/ui/SettingsSearchTarget';
import SettingsRow from '../../components/ui/SettingsRow';
import SettingsSection from '../../components/ui/SettingsSection';
import SettingsSwitchRow from '../../components/ui/SettingsSwitchRow';
import {useSettingsTopBlur} from '../../components/ui/SettingsTopBlur';
import AppText from '../../components/ui/Text';
import LoadingIndicator from '../../components/ui/LoadingIndicator';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {TVFocusable, TVFocusGuide} from '../../components/tv';
import {isTV} from '../../lib/tv';
import {isDetailedLoggingEnabled, setDetailedLogging, shareLogs, clearLogs} from '../../lib/logging/vegaLog';
import {useRemoteStore} from '../../lib/remote/remoteStore';
import {checkRevaUpdate, getRevaUpdatePopupEnabled, isRevaUpdaterAvailable, setRevaUpdatePopupEnabled} from '../../lib/services/revaAppUpdate';

const About = ({navigation}: any) => {
  const colors = useM3Colors();
  const {topInset, onScroll: handleTopBlurScroll, blurElement} = useSettingsTopBlur();
  const [detailedLogging, setDetailedLoggingState] = useState(
    isDetailedLoggingEnabled,
  );
  const [exportingLogs, setExportingLogs] = useState(false);
  const [clearingLogs, setClearingLogs] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updatePopup, setUpdatePopup] = useState(getRevaUpdatePopupEnabled);
  const checkUpdate = async () => {
    setCheckingUpdate(true);
    try { await checkRevaUpdate({manual: true}); }
    finally { setCheckingUpdate(false); }
  };

  const handleClearLogs = async () => {
    setClearingLogs(true);
    try {
      await clearLogs();
      Toast.show('Logs cleared', Toast.SHORT);
    } catch (error: any) {
      Toast.show(error?.message || 'Could not clear logs', Toast.SHORT);
    } finally {
      setClearingLogs(false);
    }
  };

  const exportLogs = async () => {
    setExportingLogs(true);
    try {
      const device = useRemoteStore.getState().connectedDevice;
      await shareLogs(
        device
          ? `Receiver ${device.type}: ${[device.manufacturer, device.model, device.name]
              .filter(Boolean)
              .join(' ')}`
          : undefined,
      );
    } catch (error: any) {
      Toast.show(
        error?.message || 'Could not export logs',
        Toast.SHORT,
      );
    } finally {
      setExportingLogs(false);
    }
  };

  // Register only while this screen is focused. A hidden screen in a
  // mounted tab or stack must not swallow back presses.
  useFocusEffect(
    useCallback(() => {
      if (!isTV) {
        return;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (navigation?.canGoBack?.()) {
          navigation.goBack();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [navigation]),
  );

  return (
    <TVFocusGuide autoFocus={true} trapFocusRight={true} trapFocusDown={true} style={{flex: 1}}>
      <SettingsSearchScrollView
        focusable={false}
        accessible={false}
        style={{flex: 1, backgroundColor: colors.background}}
        onScroll={handleTopBlurScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{paddingHorizontal: 20, paddingTop: 20 + topInset, paddingBottom: 40}}
        showsVerticalScrollIndicator={false}>
        <View className="mb-7">
          <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12}}>
            <TVFocusable
              hasTVPreferredFocus={isTV}
              accessibilityLabel="Go back"
              accessibilityRole="button"
              onPress={() => navigation.goBack()}
              borderRadius={5}
              style={{
                alignItems: 'center',
                height: 44,
                justifyContent: 'center',
                marginRight: 10,
                width: 44,
              }}>
              <MaterialCommunityIcons
                name="arrow-left"
                size={28}
                color={colors.onBackground}
              />
            </TVFocusable>
            <View style={{flex: 1}}>
              <CopperSettingsHeading index="08" label="CONTROL ROOM" title="Reva" />
            </View>
          </View>
          <AppText role="bodyLarge" className="mt-1 text-m3-on-surface-variant">
            Developed by Rakesh Sah
          </AppText>
        </View>

        <SettingsSection title="App">
          {Platform.OS === 'ios' && <SettingsRow title="Playback components"
            description="AetherEngine 7.77.0 · LGPL-3.0; FFmpeg · LGPL; libdovi and Anime4K · MIT"
            icon="file-document-outline" onPress={() => Linking.openURL('https://github.com/vega-org/vega-app/tree/main/licenses')} />}

          <SettingsRow
            title="Version"
            description={`Reva ${Application.nativeApplicationVersion || ''}`}
            icon="information-outline"
          />

          <SettingsRow
            title="Developer"
            description="Rakesh Sah"
            icon="code-tags"
          />

          <SettingsRow
            title="Open-source credits"
            description="Based on Vega and its open-source dependencies"
            icon="file-document-outline"
            divider={false}
            onPress={() => Linking.openURL(
              'https://github.com/vega-org/vega-app'
            )}
          />
        </SettingsSection>

        {isRevaUpdaterAvailable() && (
          <SettingsSection title="App updates">
            <SettingsRow title="Check for updates"
              description="Download the latest signed Reva APK here." icon="update"
              trailing={checkingUpdate ? <LoadingIndicator size={14} /> : undefined}
              onPress={checkingUpdate ? undefined : checkUpdate} />
            <SettingsSwitchRow title="Update reminders"
              description="Optionally show new stable releases on startup. Never installs automatically."
              value={updatePopup} onValueChange={next => {setUpdatePopup(next); setRevaUpdatePopupEnabled(next);}} />
          </SettingsSection>
        )}

        {!isTV && (
          <SettingsSection title="Troubleshooting">
            <SettingsSwitchRow
              title="Detailed logging"
              description="Records more detail for bug reports. Keeps up to 2 MB of logs. Turns off after 24 hours."
              value={detailedLogging}
              onValueChange={next => {
                setDetailedLoggingState(next);
                setDetailedLogging(next);
              }}
            />
            <SettingsRow
              title="Export logs"
              description="Share recent app logs with the developer. Links and sign-in data are removed."
              icon="file-document-outline"
              trailing={
                exportingLogs ? <LoadingIndicator size={14} /> : undefined
              }
              onPress={exportingLogs || clearingLogs ? undefined : exportLogs}
            />
            <SettingsRow
              title="Clear logs"
              description="Clear old logs before reproducing a problem."
              icon="delete-outline"
              divider={false}
              trailing={clearingLogs ? <LoadingIndicator size={14} /> : undefined}
              onPress={clearingLogs || exportingLogs ? undefined : handleClearLogs}
            />
          </SettingsSection>
        )}
      </SettingsSearchScrollView>
      {blurElement}

    </TVFocusGuide>
  );
};

export default About;
