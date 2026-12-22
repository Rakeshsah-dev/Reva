import CopperSettingsHeading from './components/CopperSettingsHeading';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ScreenSafeArea from '../../components/ui/ScreenSafeArea';
import ProviderAdultBadge from '../../components/ProviderAdultBadge';
import {useBrowsingProvider, useVisibleInstalledProviders} from '../../lib/hooks/useVisibleProviders';
import {
  View,
  ScrollView,
  findNodeHandle,
  Keyboard,
  Platform,
  TextInput,
  BackHandler,
  StyleSheet,
} from 'react-native';

interface ProviderItemProps {
  item: ProviderExtension;
  isSelected: boolean;
  isLast: boolean;
  colors: any;
  onSelect: (item: ProviderExtension) => void;
}

import useTVNavigationStore from '../../lib/zustand/tvNavigationStore';

function ProviderItemContent({
  item,
  isSelected,
  colors,
}: {
  item: ProviderExtension;
  isSelected: boolean;
  colors: any;
}) {
  return (
    <View className="flex-col items-center justify-center h-full p-3">
      <RenderProviderFlagIcon type={item.type} />
      {item.adult === true && (
        <View style={{position: 'absolute', left: 4, top: 6}}>
          <ProviderAdultBadge />
        </View>
      )}
      <AppText
        numberOfLines={1}
        role="labelMediumEmphasized"
        style={{
          color: isSelected ? colors.primary : colors.onSurface,
          marginTop: 9,
          textAlign: 'center',
        }}>
        {item.display_name}
      </AppText>
      {isSelected && (
        <View style={{position: 'absolute', right: 8, top: 8}}>
          <MaterialIcons
            name="check-circle"
            size={18}
            color={colors.primary}
          />
        </View>
      )}
    </View>
  );
}

const TVProviderItem = ({
  item,
  isSelected,
  isLast,
  colors,
  onSelect,
}: ProviderItemProps) => {
  const itemRef = React.useRef<View>(null);
  const [handle, setHandle] = React.useState<number | null>(null);
  const screenFocused = useIsFocused();

  return (
    <View
      style={{
        height: 84,
        marginRight: 12,
        width: 132,
      }}>
      <TVFocusable
        ref={itemRef}
        onLayout={() => {
          if (itemRef.current) {
            const h = findNodeHandle(itemRef.current);
            setHandle(h);
          }
        }}
        onFocus={() => {
          if (itemRef.current) {
            const h = findNodeHandle(itemRef.current);
            if (screenFocused && h) {
              useTVNavigationStore.getState().setActiveScreenFocusHandle(h);
            }
          }
        }}
        nextFocusRight={isLast ? handle : undefined}
        onPress={() => onSelect(item)}
        borderRadius={5}
        focusScale={1.08}
        style={{
          flex: 1,
          backgroundColor: isSelected ? colors.secondaryContainer : colors.surfaceContainerLow,
          borderColor: isSelected ? colors.primary : colors.outlineVariant,
          borderRadius: 5,
          borderWidth: isSelected ? 2 : StyleSheet.hairlineWidth,
        }}>
        <ProviderItemContent
          item={item}
          isSelected={isSelected}
          colors={colors}
        />
      </TVFocusable>
    </View>
  );
};

const MobileProviderItem = ({
  item,
  isSelected,
  colors,
  onSelect,
}: ProviderItemProps) => (
  <View
    style={{
      height: 84,
      marginRight: 12,
      width: 132,
    }}>
    <TVFocusable
      onPress={() => onSelect(item)}
      borderRadius={5}
      style={{
        flex: 1,
        backgroundColor: isSelected ? colors.secondaryContainer : colors.surfaceContainerLow,
        borderColor: isSelected ? colors.primary : colors.outlineVariant,
        borderRadius: 5,
        borderWidth: isSelected ? 2 : StyleSheet.hairlineWidth,
      }}>
      <ProviderItemContent
        item={item}
        isSelected={isSelected}
        colors={colors}
      />
    </TVFocusable>
  </View>
);

const ProviderItem = React.memo(isTV ? TVProviderItem : MobileProviderItem);
import React, {useCallback, useMemo} from 'react';
import {
  settingsStorage,
  ProviderExtension,
} from '../../lib/storage';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import useContentStore from '../../lib/zustand/contentStore';
import {
  NativeStackScreenProps,
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import {SettingsStackParamList, TabStackParamList} from '../../App';
import {MaterialIcons} from '@expo/vector-icons';
import {
  useFocusEffect,
  useIsFocused,
  useNavigation,
} from '@react-navigation/native';
import RenderProviderFlagIcon from '../../components/RenderProviderFLagIcon';
import useFollowedShowsStore from '../../lib/zustand/followedShowsStore';
import {getEpisodeUpdateIntervalLabel} from '../../lib/storage/FollowedShowsStorage';
import DnsPreference from './components/DnsPreference';
import Button from '../../components/ui/Button';
import SearchField, {type SearchFieldRef} from '../../components/ui/SearchField';
import SettingsRow from '../../components/ui/SettingsRow';
import SettingsSection, {SettingsSectionHeading} from '../../components/ui/SettingsSection';
import {useSettingsTopBlur} from '../../components/ui/SettingsTopBlur';
import AppText from '../../components/ui/Text';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {TVFocusable, TVFocusGuide} from '../../components/tv';
import {isTV} from '../../lib/tv';
import {isPlayStoreBuild} from '../../lib/appBuildConfig';
import {searchSettings} from './settingsSearch';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';
type Props = NativeStackScreenProps<SettingsStackParamList, 'Settings'>;

const Settings = ({navigation}: Props) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchFocused, setSearchFocused] = React.useState(false);
  const followedShowsCount = useFollowedShowsStore(state => state.shows.length);
  const followedUpdateInterval = useFollowedShowsStore(
    state => state.updateInterval,
  );
  const followedShowsDescription =
    followedShowsCount > 0
      ? `${followedShowsCount} ${followedShowsCount === 1 ? 'show' : 'shows'} • ${getEpisodeUpdateIntervalLabel(followedUpdateInterval)}`
      : `Automatic updates: ${getEpisodeUpdateIntervalLabel(followedUpdateInterval)}`;
  const [searchHistory, setSearchHistory] = React.useState(
    () => settingsStorage.getSettingsSearchHistory(),
  );
  const searchFieldRef = React.useRef<SearchFieldRef>(null);
  const saveSearch = () => {
    const query = searchQuery.trim();
    if (!query) return;

    const next = [
      query,
      ...searchHistory.filter(item => item.toLowerCase() !== query.toLowerCase()),
    ].slice(0, 10);
    settingsStorage.setSettingsSearchHistory(next);
    setSearchHistory(next);
  };
  const isIOS = Platform.OS === 'ios';
  const isPlayStore = isIOS || isPlayStoreBuild();
  const searching = searchQuery.trim().length > 0;
  const results = useMemo(
    () => (searching ? searchSettings(searchQuery, {isTV, isPlayStore, isIOS}) : []),
    [isIOS, isPlayStore, searchQuery, searching],
  );
  const appearanceRowRef = React.useRef<View>(null);
  const tabNavigation =
    useNavigation<NativeStackNavigationProp<TabStackParamList>>();
  const colors = useM3Colors();
  const {top} = useSafeAreaInsets();
  const {onScroll: handleTopBlurScroll, blurElement} = useSettingsTopBlur();
  const floatingTabBarInset = useFloatingTabBarInset();
  const provider = useBrowsingProvider();
  const setProvider = useContentStore(state => state.setProvider);
  const installedProviders = useVisibleInstalledProviders();

  const handleProviderSelect = useCallback(
    (item: ProviderExtension) => {
      setProvider(item);
      // Add haptic feedback
      if (settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('virtualKey', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
      // Navigate to home screen
      tabNavigation.navigate('HomeStack');
    },
    [setProvider, tabNavigation],
  );

  useFocusEffect(
    useCallback(() => {
      const currentlyFocusedInput = () =>
        (TextInput as any).currentlyFocusedInput?.() ||
        (TextInput as any).State?.currentlyFocusedInput?.();

      const backAction = () => {
        const currentlyFocused = currentlyFocusedInput();
        if (currentlyFocused || Keyboard.isVisible()) {
          (currentlyFocused as any)?.blur?.();
          Keyboard.dismiss();
          if (!isTV) setSearchFocused(false);
          return true;
        }
        // Touch devices have no other way out of the search panel, and the tab
        // navigator would otherwise take the press.
        if (!isTV) {
          if (searchFocused) {
            setSearchFocused(false);
            return true;
          }
          if (searching) {
            setSearchQuery('');
            return true;
          }
          return false;
        }
        if (isTV) {
          tabNavigation.navigate('HomeStack');
          return true;
        }
        if (navigation.canGoBack()) {
          navigation.goBack();
          return true;
        }
        tabNavigation.navigate('HomeStack');
        return true;
      };
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction,
      );
      return () => {
        backHandler.remove();
        setSearchFocused(false);
      };
    }, [isTV, navigation, searching, searchFocused, tabNavigation]),
  );

  const providersList = useMemo(
    () =>
      installedProviders.map((item, index) => (
        <ProviderItem
          key={`${item.source?.author || ''}:${item.value}`}
          item={item}
          isSelected={provider.value === item.value && provider.source?.author === item.source?.author}
          isLast={index === installedProviders.length - 1}
          colors={colors}
          onSelect={handleProviderSelect}
        />
      )),
    [installedProviders, provider.value, provider.source?.author, colors, handleProviderSelect],
  );

  return (
    <ScreenSafeArea className="bg-m3-background" {...(Platform.OS === 'ios' && !isTV ? {edges: ['left', 'right'] as const} : {})}>
      <TVFocusGuide
        autoFocus={true}
        trapFocusRight={true}
        trapFocusDown={true}
        style={{flex: 1}}>
        <ScrollView
          focusable={false}
          accessible={false}
          className="h-full w-full"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          bounces={true}
          overScrollMode="always"
          onScroll={handleTopBlurScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{
            paddingTop: 15 + (Platform.OS === 'ios' && !isTV ? top : 0),
            paddingBottom: 24 + floatingTabBarInset,
            flexGrow: 1,
          }}>
          <View className="p-5">
            <View style={{marginBottom: 22}}>
              <CopperSettingsHeading
                index="05"
                label="CONTROL ROOM"
                title="Settings"
                description="Set up your Reva experience"
              />
            </View>

            {isTV ? (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20}}>
                <View style={{flex: 1}}>
                  <SearchField
                    ref={searchFieldRef}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    onSubmit={saveSearch}
                    onFocusChange={focused => setSearchFocused(focused)}
                    placeholder="Search settings"
                    hasTVPreferredFocus={false}
                  />
                </View>
                {searchQuery.length > 0 && (
                  <TVFocusable
                    accessibilityLabel="Clear settings search"
                    accessibilityRole="button"
                    borderRadius={5}
                    onPress={() => {
                      setSearchQuery('');
                      searchFieldRef.current?.focus();
                    }}
                    style={{
                      alignItems: 'center',
                      backgroundColor: colors.surfaceContainerHigh,
                      borderRadius: 5,
                      height: 48,
                      justifyContent: 'center',
                      width: 48,
                    }}>
                    <MaterialIcons name="close" size={22} color={colors.onSurfaceVariant} />
                  </TVFocusable>
                )}
              </View>
            ) : (
              <View style={{marginBottom: 20}}>
                <SearchField
                  ref={searchFieldRef}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmit={saveSearch}
                  onClear={() => {
                    setSearchQuery('');
                    searchFieldRef.current?.blur();
                    setSearchFocused(false);
                    Keyboard.dismiss();
                  }}
                  onFocusChange={setSearchFocused}
                  placeholder="Search settings"
                />
              </View>
            )}
            {searching ? (
              results.length > 0 ? (
                <SettingsSection title="Search results">
                  {results.map((result, index) => result.route === 'Settings' ? (
                    <DnsPreference key={result.label} />
                  ) : (
                    <SettingsRow
                      key={result.label}
                      title={result.label}
                      description={result.page}
                      divider={index < results.length - 1}
                      onPress={() => {
                        saveSearch();
                        Keyboard.dismiss();
                        switch (result.route) {
                          case 'Settings':
                          case 'Extensions':
                          case 'DownloadsStack':
                          case 'PlayerControlSettings':
                            navigation.navigate(result.route);
                            break;
                          default:
                            navigation.navigate(result.route, {setting: result.target ?? (result.label === result.page || result.page === 'Reva' ? undefined : result.label)});
                        }
                      }}
                    />
                  ))}
                </SettingsSection>
              ) : (
                <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant}}>
                  No matching settings
                </AppText>
              )
            ) : searchFocused && searchHistory.length > 0 ? (
              <>
                <SettingsSection title="Recent searches">
                  {searchHistory.map((query, index) => (
                    <SettingsRow
                      key={query}
                      title={query}
                      icon="history"
                      divider={index < searchHistory.length - 1}
                      onPress={() => {
                        setSearchQuery(query);
                        Keyboard.dismiss();
                      }}
                    />
                  ))}
                </SettingsSection>
                <View style={{alignItems: 'center'}}>
                  <Button
                    variant="text"
                    onPress={() => {
                      settingsStorage.setSettingsSearchHistory([]);
                      setSearchHistory([]);
                      if (isTV) searchFieldRef.current?.focus();
                    }}>
                    Clear search history
                  </Button>
                </View>
              </>
            ) : (
              <>
                <SettingsSection index="01" title="Appearance">
                  <SettingsRow
                    ref={appearanceRowRef}
                    hasTVPreferredFocus={isTV}
                    title="Appearance"
                    description="Theme, artwork, and navigation"
                    icon="palette-outline"
                    divider={false}
                    onPress={() => navigation.navigate('Appearance')}
                  />
                </SettingsSection>

                <SettingsSection index="02" title="Playback">
                  <SettingsRow
                    title="Player settings"
                    description="Playback controls, subtitles, casting, and gestures"
                    icon="play-circle-outline"
                    divider={false}
                    onPress={() => navigation.navigate('PlayerSettings')}
                  />
                </SettingsSection>

                <SettingsSection index="03" title="Downloads">
                  <SettingsRow
                    title="Downloads"
                    description="View saved videos and active downloads"
                    icon="download-circle-outline"
                    onPress={() => navigation.navigate('DownloadsStack')}
                  />
                  <SettingsRow
                    title="Preferences"
                    description="Download location, search, and app behaviour"
                    icon="tune-variant"
                    divider={false}
                    onPress={() => navigation.navigate('Preferences')}
                  />
                </SettingsSection>

                <View style={{marginBottom: 16}}>
                  <SettingsSectionHeading index="04" title="Providers" />
                  <ScrollView
                    horizontal
                    nestedScrollEnabled
                    focusable={false}
                    accessible={false}
                    showsHorizontalScrollIndicator={false}
                    style={{flexGrow: 0}}
                    contentContainerStyle={{alignItems: 'center', paddingVertical: isTV ? 6 : 2}}>
                    <View style={{flexDirection: 'row', alignItems: 'center'}}>
                      {providersList}
                    </View>
                    {installedProviders.length === 0 && (
                      <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant}}>
                        No providers installed
                      </AppText>
                    )}
                  </ScrollView>
                </View>
                <SettingsSection title="Provider tools">
                  <SettingsRow
                    title="Provider Manager"
                    description="Install, update, and test provider extensions"
                    icon="puzzle-outline"
                    divider={false}
                    onPress={() => navigation.navigate('Extensions')}
                  />
                </SettingsSection>

                <SettingsSection index="05" title="Network">
                  <DnsPreference />
                </SettingsSection>

                <SettingsSection index="06" title="Notifications">
                  <SettingsRow
                    title="Followed shows"
                    description={followedShowsDescription}
                    icon="bell-outline"
                    divider={false}
                    onPress={() => navigation.navigate('FollowedShows')}
                  />
                </SettingsSection>

                <SettingsSection index="07" title="Data Management">
                  <SettingsRow
                    title="Data management"
                    description="Backups, cache, watch progress, and sync"
                    icon="database-outline"
                    divider={false}
                    onPress={() => navigation.navigate('DataManagement')}
                  />
                </SettingsSection>

                <SettingsSection index="08" title="Reva">
                  <SettingsRow
                    title="Diagnostics and licenses"
                    description="Version, troubleshooting and open-source credits"
                    icon="information-outline"
                    onPress={() => navigation.navigate('About')}
                  />
                  <SettingsRow
                    title="Developer: Rakesh Sah"
                    description="Reva by Rakesh"
                    icon="code-tags"
                    divider={false}
                  />
                </SettingsSection>
              </>
            )}
          </View>
        </ScrollView>
        {blurElement}
      </TVFocusGuide>
    </ScreenSafeArea>
  );
};

export default Settings;
