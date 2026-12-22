import React from 'react';
import {Image, Pressable, View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import AppText from './ui/Text';
import {useM3Colors} from '../theme/M3PaletteContext';
import useCopperHeroStore from '../lib/zustand/copperHeroStore';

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
  const accent = useCopperHeroStore(state => state.accent);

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
        style={{width: 48, height: 48, borderRadius: 8}}
      />

      <View style={{flex: 1, minWidth: 0}}>
        <AppText
          role="headlineMediumEmphasized"
          style={{
            color: colors.onBackground,
            letterSpacing: -1.5,
          }}>
          REVA
        </AppText>

        <AppText
          role="labelSmall"
          numberOfLines={1}
          style={{color: colors.onSurfaceVariant}}>
          BY RAKESH
        </AppText>
      </View>

      {[
        {icon: 'layers-outline' as const,
         label: provider ? `Switch provider, current: ${provider}` : 'Switch provider',
         text: 'Source',
         action: onMenu},
        {icon: 'magnify' as const,
         label: 'Search content',
         text: undefined,
         action: onSearch},
      ].map(item => item.action ? (
        <Pressable
          key={item.icon}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={item.action}
          style={({pressed}) => ({
            minWidth: item.text ? 81 : 45,
            paddingHorizontal: item.text ? 8 : 0,
            height: 48,
            borderRadius: 5,
            flexDirection: 'row',
            gap: 5,
            borderWidth: 1,
            borderColor: item.text ? accent : colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{scale: pressed ? 0.94 : 1}],
          })}>
          <MaterialCommunityIcons
            name={item.icon}
            size={item.text ? 17 : 24}
            color={item.text ? accent : colors.onSurface}
          />
          {item.text ? <AppText role="labelMediumEmphasized" style={{color: colors.onSurface}}>{item.text}</AppText> : null}
        </Pressable>
      ) : null)}
    </View>
  );
}
