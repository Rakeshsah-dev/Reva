import React from 'react';
import {Image, Pressable, View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import AppText from './ui/Text';
import GlassReflection from './ui/GlassReflection';
import {isLightHex} from '../theme/seeds';
import {useM3Colors} from '../theme/M3PaletteContext';

interface Props {
  provider?: string;
  onMenu?: () => void;
  onSearch?: () => void;
}

export default function RevaHomeHeader({
  provider,
  onMenu,
  onSearch,
}: Props) {
  const colors = useM3Colors();

  return (
    <View style={{
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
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
