import {SettingsSearchScrollView} from '../../components/ui/SettingsSearchTarget';
import {useFocusEffect} from '@react-navigation/native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useState} from 'react';
import {BackHandler, Platform, View} from 'react-native';
import type {SettingsStackParamList} from '../../App';
import AppearancePreference from './components/AppearancePreference';
import CopperSettingsHeading from './components/CopperSettingsHeading';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';
import SettingsChoiceDialog from '../../components/ui/SettingsChoiceDialog';
import SettingsRow from '../../components/ui/SettingsRow';
import SettingsSection from '../../components/ui/SettingsSection';
import SettingsSwitchRow from '../../components/ui/SettingsSwitchRow';
import {useSettingsTopBlur} from '../../components/ui/SettingsTopBlur';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {useThemeBackdrop} from '../../theme/ThemeBackdropContext';
import {TVFocusable, TVFocusGuide} from '../../components/tv';
import NavigationTabsModal from '../../components/settings/NavigationTabsModal';
import {formatNavigationTabsSummary} from '../../lib/navigation/navigationTabs';
import {isTV} from '../../lib/tv';
import useFeedStore from '../../lib/zustand/feedStore';
import useNavigationPreferencesStore from '../../lib/zustand/navigationPreferencesStore';

type Props = NativeStackScreenProps<SettingsStackParamList, 'Appearance'>;

const iOSBottomBarStyles = [
  {value: 'material', label: 'Material', description: 'Standard navigation bar'},
  {value: 'glass', label: 'Glass', description: 'Floating, rounded navigation bar'},
] as const;

const copperBottomBarStyles = [
  {value: 'glass', label: 'Copper track', description: 'Full-width copper rule with a moving marker'},
  {value: 'material', label: 'Minimal', description: 'Quiet border with a coloured active marker'},
] as const;

const glassSettingsSearchFallback = {
  'Hide glass bar on subpages': 'Bottom bar style',
};

const Appearance = ({navigation}: Props) => {
  const colors = useM3Colors();
  const isiOS = Platform.OS === 'ios';
  const bottomBarStyles = isiOS ? iOSBottomBarStyles : copperBottomBarStyles;
  const ThemeBackdrop = useThemeBackdrop();
  const floatingTabBarInset = useFloatingTabBarInset();
  const {topInset, onScroll: handleTopBlurScroll, blurElement} = useSettingsTopBlur();
  const [showBottomBarStyles, setShowBottomBarStyles] = useState(false);
  const [showNavigationTabs, setShowNavigationTabs] = useState(false);
  const showTabBarLabels = useNavigationPreferencesStore(
    state => state.showTabBarLabels,
  );
  const setShowTabBarLabels = useNavigationPreferencesStore(
    state => state.setShowTabBarLabels,
  );
  const showHamburgerMenu = useNavigationPreferencesStore(
    state => state.showHamburgerMenu,
  );
  const setShowHamburgerMenu = useNavigationPreferencesStore(
    state => state.setShowHamburgerMenu,
  );
  const glassTabBar = useNavigationPreferencesStore(state => state.glassTabBar);
  const setGlassTabBar = useNavigationPreferencesStore(state => state.setGlassTabBar);
  const hideGlassTabBarInSubpages = useNavigationPreferencesStore(
    state => state.hideGlassTabBarInSubpages,
  );
  const setHideGlassTabBarInSubpages = useNavigationPreferencesStore(
    state => state.setHideGlassTabBarInSubpages,
  );
  const navigationTabOrder = useNavigationPreferencesStore(
    state => state.navigationTabOrder,
  );
  const hiddenNavigationTabs = useNavigationPreferencesStore(
    state => state.hiddenNavigationTabs,
  );
  const showContinueWatching = useNavigationPreferencesStore(state => state.showContinueWatching);
  const setShowContinueWatching = useNavigationPreferencesStore(state => state.setShowContinueWatching);
  const showFeedHero = useFeedStore(state => state.showHero);
  const setShowFeedHero = useFeedStore(state => state.setShowHero);
  const showFeedSearch = useFeedStore(state => state.showSearch);
  const setShowFeedSearch = useFeedStore(state => state.setShowSearch);

  // Register only while this screen is focused. A hidden screen in a
  // mounted tab or stack must not swallow back presses.
  useFocusEffect(
    useCallback(() => {
      if (!isTV) {
        return;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        navigation.goBack();
        return true;
      });
      return () => sub.remove();
    }, [navigation]),
  );

  return (
    <TVFocusGuide
      autoFocus={true}
      trapFocusRight={true}
      style={{flex: 1, backgroundColor: colors.background}}>
      <ThemeBackdrop />
      <SettingsSearchScrollView
        focusable={false}
        accessible={false}
        searchFallback={isiOS && !glassTabBar ? glassSettingsSearchFallback : undefined}
        style={{backgroundColor: 'transparent'}}
        onScroll={handleTopBlurScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20 + topInset,
          paddingBottom: 40 + floatingTabBarInset,
        }}
        showsVerticalScrollIndicator={false}>
        <View
          style={{alignItems: 'center', flexDirection: 'row', marginBottom: 24}}>
          <TVFocusable
            hasTVPreferredFocus={isTV}
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={navigation.goBack}
            borderRadius={5}
            style={{
              alignItems: 'center',
              height: 44,
              backgroundColor: colors.surfaceContainerLow,
              borderColor: colors.outlineVariant,
              borderWidth: 1,
              borderRadius: 5,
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
            <CopperSettingsHeading index="01" label="CONTROL ROOM" title="Appearance" />
          </View>
        </View>
        <AppearancePreference />
        <SettingsSection title="Navigation">
          {!isTV && (
            <SettingsRow
              title="Bottom bar style"
              description={bottomBarStyles.find(option => option.value === (glassTabBar ? 'glass' : 'material'))?.label}
              onPress={() => setShowBottomBarStyles(true)}
            />
          )}
          {!isTV && (!isiOS || glassTabBar) && (
            <SettingsSwitchRow
              title={isiOS ? 'Hide glass bar on subpages' : 'Hide bottom bar on subpages'}
              description={isiOS ? 'Hide the floating Glass bar on detail and settings pages' : 'Keep title details and settings subpages clear'}
              value={hideGlassTabBarInSubpages}
              onValueChange={setHideGlassTabBarInSubpages}
            />
          )}
          <SettingsSwitchRow
            title="Tab bar labels"
            description="Show destination names below navigation icons"
            value={showTabBarLabels}
            onValueChange={setShowTabBarLabels}
          />
          <SettingsRow
            title="Navigation tabs"
            description={formatNavigationTabsSummary(
              navigationTabOrder,
              hiddenNavigationTabs,
            )}
            onPress={() => setShowNavigationTabs(true)}
            divider={false}
          />
        </SettingsSection>
        <SettingsSection title="Home">
          <SettingsSwitchRow
            title={isiOS ? 'Hamburger menu' : 'Home source button'}
            description={isiOS ? 'Show the provider menu button on Home' : 'Show the Source button for the provider dial on Home'}
            value={showHamburgerMenu}
            onValueChange={setShowHamburgerMenu}
          />
          <SettingsSwitchRow
            title="Continue watching"
            description="Show Continue Watching on Home and make it available as a Feed catalog. Playback positions are always saved."
            value={showContinueWatching}
            onValueChange={setShowContinueWatching}
            divider={false}
          />
        </SettingsSection>
        <SettingsSection title="Feed">
          <SettingsSwitchRow
            title="Show hero"
            description="Show a featured hero banner on Feed using metadata API"
            value={showFeedHero}
            onValueChange={setShowFeedHero}
          />
          <SettingsSwitchRow
            title="Show search"
            description="Show a TMDB search bar on Feed"
            value={showFeedSearch}
            onValueChange={setShowFeedSearch}
            divider={false}
          />
        </SettingsSection>
      </SettingsSearchScrollView>
      {blurElement}
      {showBottomBarStyles && (
        <SettingsChoiceDialog
          title="Bottom bar style"
          choices={bottomBarStyles}
          selected={glassTabBar ? 'glass' : 'material'}
          onSelect={style => {
            setGlassTabBar(style === 'glass');
            setShowBottomBarStyles(false);
          }}
          onDismiss={() => setShowBottomBarStyles(false)}
        />
      )}
      {showNavigationTabs && (
        <NavigationTabsModal
          visible
          onClose={() => setShowNavigationTabs(false)}
        />
      )}
    </TVFocusGuide>
  );
};

export default Appearance;
