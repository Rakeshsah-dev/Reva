import React from 'react';
import {Image, Pressable, useWindowDimensions, View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import AppText from './ui/Text';
import GlassReflection from './ui/GlassReflection';
import {isLightHex} from '../theme/seeds';
import {useM3Colors} from '../theme/M3PaletteContext';

interface Props {
  provider?: string;
  onMenu?: () => void;
  onReels?: () => void;
  onSearch?: () => void;
}

export default function RevaHomeHeader({
  provider,
  onMenu,
  onReels,
  onSearch,
}: Props) {
  const colors = useM3Colors();
  const {width} = useWindowDimensions();

  return (
    <View style={{
      paddingHorizontal: width < 380 ? 10 : 20,
      paddingTop: 12,
      paddingBottom: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: width < 400 ? 6 : 12,
    }}>
      <Image
        source={require('../../assets/reva/icon.png')}
        resizeMode="contain"
        style={{width: 48, height: 48, borderRadius: 13}}
      />

      <View style={{flex: 1, minWidth: 0}}>
        <AppText
          role="headlineMediumEmphasized"
          style={{
            color: colors.onBackground,
            letterSpacing: -1.5,
          }}>
          reva.
        </AppText>

        <AppText
          role="labelSmall"
          numberOfLines={1}
          style={{color: colors.onSurfaceVariant}}>
          {provider || 'BY RAKESH'}
        </AppText>
      </View>

      {onReels && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Reels"
          onPress={onReels}
          style={({pressed}) => ({
            height: 48, minWidth: 48, borderRadius: 24, paddingHorizontal: 12,
            flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
            backgroundColor: colors.primaryContainer,
            opacity: pressed ? 0.75 : 1,
          })}>
          <GlassReflection light={isLightHex(colors.background)} corners={{borderRadius: 24}} />
          <MaterialCommunityIcons name="movie-open-play-outline" size={22} color={colors.onPrimaryContainer} />
          {width >= 358 && <AppText role="labelLarge" style={{color: colors.onPrimaryContainer}}>Reels</AppText>}
        </Pressable>
      )}

      {[
        {icon: 'layers-outline' as const,
         label: 'Open provider drawer',
         action: onMenu},
        {icon: 'magnify' as const,
         label: 'Search content',
         action: onSearch},
      ].map(item => item.action ? (
        <Pressable
          key={item.icon}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={item.action}
          style={({pressed}) => ({
            width: 48,
            height: 48,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{scale: pressed ? 0.94 : 1}],
          })}>
          <GlassReflection light={isLightHex(colors.background)} corners={{borderRadius: 24}} />
          <MaterialCommunityIcons
            name={item.icon}
            size={24}
            color={colors.onSurface}
          />
        </Pressable>
      ) : null)}
    </View>
  );
}
