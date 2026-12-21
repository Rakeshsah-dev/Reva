import {COPPER_DETAILS_ARTWORK_HEIGHT} from './titleDetailsLayout';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import {View} from 'react-native';
import SkeletonLoader from '../../../components/Skeleton';
import {TVFocusable} from '../../../components/tv';
import {isTV} from '../../../lib/tv/constants';
import {useM3Colors} from '../../../theme/M3PaletteContext';

const InfoSkeleton = ({onBack}: {onBack: () => void}) => {
  const insets = useSafeAreaInsets();
  const colors = useM3Colors();
  return (
  <View style={{backgroundColor: colors.background, flex: 1}}>
    <SkeletonLoader
      show
      height={COPPER_DETAILS_ARTWORK_HEIGHT}
      width="100%"
      marginVertical={0}
      style={{borderRadius: 0}}
    />
    <TVFocusable
      accessibilityLabel="Go back"
      accessibilityRole="button"
      hasTVPreferredFocus={isTV}
      borderRadius={5}
      onPress={onBack}
      style={{
        borderRadius: 5,
        alignItems: 'center',
        height: 48,
        justifyContent: 'center',
        left: 10,
        position: 'absolute',
        top: isTV ? 36 : insets.top + 12,
        width: 48,
      }}>
      <MaterialCommunityIcons name="arrow-left" color={colors.onBackground} size={28} />
    </TVFocusable>
    <View style={{gap: 14, paddingHorizontal: 20, paddingTop: 22}}>
      <View style={{height: 2, backgroundColor: colors.primary, width: 22}} />
      <SkeletonLoader show height={38} width={190} marginVertical={0} />
      <View style={{flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.outlineVariant}}>
        {[0, 1, 2, 3].map(index => (
          <View key={index} style={{flex: 1, borderLeftWidth: 1, borderColor: colors.outlineVariant,
            paddingVertical: 8, paddingLeft: 8, gap: 5}}>
            <SkeletonLoader show height={11} width="35%" marginVertical={0} />
            <SkeletonLoader show height={12} width="70%" marginVertical={0} />
          </View>
        ))}
      </View>
      <SkeletonLoader show height={24} width={130} marginVertical={4} />
      <SkeletonLoader show height={18} width="100%" marginVertical={0} />
      <SkeletonLoader show height={18} width="92%" marginVertical={0} />
      <SkeletonLoader show height={18} width="76%" marginVertical={0} />
      <SkeletonLoader show height={28} width={120} marginVertical={10} />
      <SkeletonLoader show height={72} width="100%" marginVertical={0} />
    </View>
  </View>
  );
};

export default InfoSkeleton;
