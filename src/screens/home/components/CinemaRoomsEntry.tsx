import React, {memo} from 'react';
import {View, StyleSheet} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import AppText from '../../../components/ui/Text';
import {TVFocusable} from '../../../components/tv';

/** A low-cost Home entry; theatre illustrations are only drawn inside Rooms. */
const CinemaRoomsEntry = memo(({onPress}: {onPress: () => void}) => (
  <TVFocusable
    testID="cinema-rooms-entry"
    accessibilityRole="button"
    accessibilityLabel="Cinema Rooms"
    accessibilityHint="Browse themed cinema rooms and save titles"
    onPress={onPress}
    borderRadius={18}
    style={{marginHorizontal:20, marginTop:10, marginBottom:24}}>
    <LinearGradient colors={['#2F1E26', '#17171A', '#202B37']} start={{x:0,y:0}} end={{x:1,y:1}}
      style={styles.card}>
      <View style={{height:52,width:52,borderRadius:14,backgroundColor:'#3C2828',borderWidth:1,borderColor:'#A56649',alignItems:'center',justifyContent:'center'}}>
        <MaterialCommunityIcons name="theater" size={29} color="#FFD8AD" />
      </View>
      <View style={{flex:1,marginHorizontal:13}}>
        <AppText role="labelSmall" style={{color:'#E6B284',letterSpacing:2.5,fontWeight:'700'}}>ENTER THE THEATRE</AppText>
        <AppText role="titleLarge" style={{fontWeight:'700',color:'#FAE9D6',marginTop:2}}>Cinema Rooms</AppText>
        <AppText role="bodySmall" style={{color:'#D8C6BD',marginTop:3}}>Choose a mood. Discover your catalogue.</AppText>
      </View>
      <MaterialCommunityIcons name="chevron-right" color="#FFD8AD" size={26} />
    </LinearGradient>
  </TVFocusable>
));
const styles = StyleSheet.create({
  card:{minHeight:108,borderRadius:18,borderWidth:1,borderColor:'#674B43',padding:16,flexDirection:'row',alignItems:'center',overflow:'hidden'},
});
export default CinemaRoomsEntry;
