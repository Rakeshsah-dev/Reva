import React from 'react';
import {StyleSheet, View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import AppText from '../../../components/ui/Text';
import {TVFocusable} from '../../../components/tv';

export default function FlicksEntry({onPress}: {onPress: () => void}) {
  return (
    <View style={styles.section}>
      <AppText role="titleMediumEmphasized" style={styles.heading}>
        Experimental features
      </AppText>
      <TVFocusable accessibilityRole="button" accessibilityLabel="Open Flicks, experimental"
        onPress={onPress} borderRadius={18} style={styles.card}>
        <View style={styles.icon}><MaterialCommunityIcons name="movie-play-outline" size={28} color="#FF693D" /></View>
        <View style={styles.copy}>
          <View style={styles.titleRow}>
            <AppText role="titleLarge" style={styles.title}>Flicks</AppText>
            <AppText role="labelSmall" style={styles.badge}>BETA</AppText>
          </View>
          <AppText role="bodySmall" style={styles.sub}>Swipe through short scenes. Discover your next watch.</AppText>
        </View>
        <MaterialCommunityIcons name="chevron-right" color="#F4E8D9" size={26} />
      </TVFocusable>
    </View>
  );
}

const styles = StyleSheet.create({
  section:{marginHorizontal:16, marginVertical:12, gap:10},
  heading:{fontWeight:'700'},
  card:{flexDirection:'row', alignItems:'center', gap:12, padding:14, borderRadius:18, backgroundColor:'#202124', borderWidth:1, borderColor:'#FF693D55'},
  icon:{width:46,height:54,borderRadius:13,backgroundColor:'#FF693D22',alignItems:'center',justifyContent:'center'},
  copy:{flex:1,gap:3},
  titleRow:{flexDirection:'row',alignItems:'center',gap:8},
  title:{color:'#F4E8D9',fontWeight:'800'},
  badge:{color:'#FF693D',fontWeight:'800',backgroundColor:'#FF693D20',borderRadius:6,paddingHorizontal:6,paddingVertical:3},
  sub:{color:'#C6BDB5'},
});
