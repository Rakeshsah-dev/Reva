import React, {memo, useCallback, useMemo, useRef, useState} from 'react';
import {
  FlatList, Image, ScrollView, StyleSheet, View, useWindowDimensions,
  type ListRenderItem,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type {HomeStackParamList} from '../../App';
import AppText from '../../components/ui/Text';
import {TVFocusable, TVFocusGuide} from '../../components/tv';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';
import {isTV} from '../../lib/tv/constants';
import {Toast} from '../../platform/feedback';
import {mainStorage} from '../../lib/storage';
import {
  CINEMA_ROOMS, roomById, buildRoomMatches, filterRoomTitles,
  parseSavedRoomTitles, savedForRoom, toggleRoomTitle,
  type CinemaRoom, type RoomFilter, type RoomTitle, type CinemaRoomId,
} from '../../lib/cinemaRooms/model';
import {useCinemaCatalogue} from '../../lib/cinemaRooms/useCinemaCatalogue';
import CinemaRoomArt from './components/CinemaRoomArt';

const SAVED_KEY = 'cinemaRoomsSavedV1';
const INK = '#121517';
const IVORY = '#F4E8D9';
const MUTED = '#C1B5AC';
const COPPER = '#F7B07C';
const GAP = 14;

function BackButton({onPress, accent = COPPER, label = 'Back'}: {
  onPress: () => void; accent?: string; label?: string;
}) {
  return (
    <TVFocusable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      focusBorderColor={accent} borderRadius={12} style={styles.back}>
      <MaterialCommunityIcons name="arrow-left" size={24} color={IVORY} />
    </TVFocusable>
  );
}

const GalleryCard = memo(({room, width, onEnter}: {
  room: CinemaRoom; width: number; onEnter: (roomId: CinemaRoomId) => void;
}) => {
  const press = useCallback(() => onEnter(room.id), [onEnter, room.id]);
  return (
    <TVFocusable
      onPress={press}
      testID={`cinema-room-${room.id}`}
      accessibilityRole="button"
      accessibilityLabel={room.name}
      accessibilityHint={room.description}
      focusBorderColor={room.accent}
      borderRadius={22}
      style={{width, marginBottom:GAP}}>
      <View style={[styles.galleryCard, {borderColor:room.accent+'65', height:isTV?240:218, backgroundColor:room.surface}]}>
        <View accessible={false} pointerEvents="none" style={StyleSheet.absoluteFill}><CinemaRoomArt roomId={room.id} /></View>
        <LinearGradient colors={['#08090D18','#0B0B1430','#0D0A12F2']}
          locations={[0,0.30,1]} style={StyleSheet.absoluteFill}/>
        <View style={styles.galleryNumber}>
          <AppText role="labelSmall" style={{color:room.accent,fontWeight:'700',letterSpacing:1.8}}>ROOM {room.number}</AppText>
        </View>
        <View style={styles.galleryBottom}>
          <AppText role="labelSmall" style={{color:room.accent,fontWeight:'700',letterSpacing:2.6}}>{room.subtitle}</AppText>
          <AppText role="headlineMedium" style={styles.galleryTitle}>{room.name}</AppText>
          <View style={{flexDirection:'row',alignItems:'center',marginTop:8}}>
            <AppText role="labelMedium" style={{color:IVORY,flex:1}}>Enter room</AppText>
            <View style={{backgroundColor:room.accent,borderRadius:14,padding:5}}>
              <MaterialCommunityIcons name="arrow-right" size={21} color={room.background}/>
            </View>
          </View>
        </View>
      </View>
    </TVFocusable>
  );
});

export function CinemaRooms({navigation}: NativeStackScreenProps<HomeStackParamList,'CinemaRooms'>) {
  const {top,bottom,left,right} = useSafeAreaInsets();
  const tabInset = useFloatingTabBarInset();
  const {width} = useWindowDimensions();
  const side = isTV ? 42 : 20;
  const available = Math.max(160,width-left-right-side*2);
  const columns = available >= 800 ? 3 : available >= 540 ? 2 : 1;
  const cardWidth = Math.floor((available-(columns-1)*GAP)/columns);
  const enter = useCallback((roomId: CinemaRoomId) => navigation.navigate('CinemaRoom',{roomId}),[navigation]);

  return (
    <TVFocusGuide autoFocus style={{flex:1,backgroundColor:INK}}>
      <StatusBar style="light"/>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{
        paddingTop:top+(isTV?12:10),paddingLeft:left+side,paddingRight:right+side,
        paddingBottom:Math.max(bottom,tabInset)+28,
      }}>
        <View style={{flexDirection:'row',alignItems:'center',marginBottom:18}}>
          <BackButton onPress={() => navigation.goBack()} label="Back to Home"/>
          <View style={{flex:1,marginLeft:12}}>
            <AppText role="labelSmall" style={styles.eyebrow}>REVA / THEATRE COLLECTION</AppText>
            <AppText role="headlineLarge" style={styles.screenTitle}>Cinema Rooms</AppText>
          </View>
        </View>
        <AppText role="bodyMedium" style={[styles.body,{marginBottom:24,maxWidth:680}]}>
          Choose a themed theatre. Each room discovers matching titles from the catalogue your provider has already loaded.
        </AppText>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:GAP}}>
          {CINEMA_ROOMS.map(room => <GalleryCard key={room.id} room={room} width={cardWidth} onEnter={enter}/>)}
        </View>
        <AppText role="labelMedium" style={{color:MUTED,marginTop:4,lineHeight:20}}>
          Your provider determines catalogue and playback availability. Room shelves save locally on this device.
        </AppText>
      </ScrollView>
    </TVFocusGuide>
  );
}

type FilterChipProps = {filter: RoomFilter; label: string; active: boolean; accent: string; onSelect:(filter:RoomFilter)=>void};
const FilterChip = memo(({filter,label,active,accent,onSelect}:FilterChipProps) => (
  <TVFocusable testID={`cinema-filter-${filter}`} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{selected:active}} onPress={() => onSelect(filter)} borderRadius={30}
    focusBorderColor={accent} style={{backgroundColor:active?accent:'#FFFFFF0D',borderWidth:1,borderColor:active?accent:'#FFFFFF26',paddingHorizontal:14,paddingVertical:9,borderRadius:30}}>
    <AppText role="labelLarge" style={{color:active?'#171314':IVORY,fontWeight:active?'700':'500'}}>{label}</AppText>
  </TVFocusable>
));

const RoomPoster = memo(({title,width,accent,surface,saved,onOpen,onSave}: {
  title:RoomTitle;width:number;accent:string;surface:string;saved:boolean;
  onOpen:(title:RoomTitle)=>void;onSave:(title:RoomTitle)=>void;
}) => {
  const [failed,setFailed] = useState(false);
  React.useEffect(()=>{setFailed(false);},[title.image]);
  return (
    <View style={{width,marginBottom:18}}>
      <TVFocusable onPress={()=>onOpen(title)} accessibilityRole="button"
        accessibilityLabel={title.title} accessibilityHint="Open title details and available sources"
        focusBorderColor={accent} borderRadius={14}>
        <View style={{borderRadius:14,overflow:'hidden',backgroundColor:surface,borderWidth:1,borderColor:'#FFFFFF1C'}}>
          <View style={{width:'100%',aspectRatio:2/3,justifyContent:'center',alignItems:'center'}}>
            <MaterialCommunityIcons name="filmstrip" color={accent+'70'} size={44}/>
            {title.image && !failed ? <Image source={{uri:title.image}} onError={()=>setFailed(true)}
              resizeMethod="resize" resizeMode="cover" style={StyleSheet.absoluteFill}/> : null}
            <LinearGradient colors={['#00000000','#09080CE8']} style={{height:54,position:'absolute',bottom:0,left:0,right:0}}/>
            <View style={{position:'absolute',bottom:9,right:9,borderRadius:20,backgroundColor:'#09090BC9',padding:6}}>
              <MaterialCommunityIcons name="play" color={accent} size={18}/>
            </View>
          </View>
        </View>
        <AppText role="labelMediumEmphasized" numberOfLines={2} style={{color:IVORY,marginTop:8,minHeight:34,fontWeight:'700'}}>{title.title}</AppText>
        <AppText role="labelSmall" numberOfLines={1} style={{color:MUTED,marginTop:2}}>
          {[title.year, title.type==='movie'?'Film':title.type==='series'?'Series':undefined].filter(Boolean).join(' · ')||title.sourceShelf||'Catalogue title'}
        </AppText>
      </TVFocusable>
      <TVFocusable onPress={()=>onSave(title)} accessibilityRole="button" accessibilityLabel={`${saved?'Remove':'Save'} ${title.title} ${saved?'from':'to'} room shelf`}
        accessibilityState={{selected:saved}} focusBorderColor={accent} borderRadius={10}
        style={{flexDirection:'row',alignItems:'center',justifyContent:'center',paddingVertical:9,marginTop:7,borderRadius:10,borderWidth:1,borderColor:saved?accent+'75':'#FFFFFF25',backgroundColor:saved?accent+'15':'#FFFFFF08'}}>
        <MaterialCommunityIcons name={saved?'bookmark':'bookmark-outline'} color={accent} size={18}/>
        <AppText role="labelSmall" style={{marginLeft:6,color:saved?accent:IVORY}}>{saved?'Saved':'Save'}</AppText>
      </TVFocusable>
    </View>
  );
});

type RoomProps = NativeStackScreenProps<HomeStackParamList,'CinemaRoom'>;
export function CinemaRoom({navigation,route}:RoomProps) {
  const room = roomById(route.params?.roomId);
  return room ? <RoomContent key={room.id} room={room} navigation={navigation}/> : (
    <View style={[styles.invalid,{backgroundColor:INK}]}>
      <BackButton onPress={()=>navigation.goBack()}/>
      <AppText role="titleMedium" style={{color:IVORY,marginTop:16}}>This cinema room is unavailable.</AppText>
    </View>
  );
}

function RoomContent({room,navigation}:{room:CinemaRoom;navigation:RoomProps['navigation']}) {
  const {top,bottom,left,right} = useSafeAreaInsets();
  const tabInset = useFloatingTabBarInset();
  const {width} = useWindowDimensions();
  const side = isTV ? 38 : 20;
  const available = Math.max(144,width-side*2-left-right);
  const columns = available >= 1060 ? 5 : available >= 760 ? 4 : available >= 520 ? 3 : 2;
  const posterWidth = Math.floor((available-(columns-1)*GAP)/columns);
  const {provider,providerKey,rows,isPartial} = useCinemaCatalogue();
  const [filter,setFilter] = useState<RoomFilter>('all');
  const [saved,setSaved] = useState(()=>parseSavedRoomTitles(mainStorage.getString(SAVED_KEY)));
  const latestSaved = useRef(saved);
  const matches = useMemo(()=>buildRoomMatches(room.id,rows,provider.value),[room.id,rows,provider.value]);
  const roomSaved = useMemo(()=>savedForRoom(saved,room.id,providerKey),[saved,room.id,providerKey]);
  const savedLinks = useMemo(()=>new Set(roomSaved.map(item=>item.link)),[roomSaved]);
  const titles = useMemo(()=>filter==='saved'?roomSaved:filterRoomTitles(matches.titles,filter),
    [filter,roomSaved,matches]);
  const open = useCallback((title:RoomTitle)=>{
    if (!provider.value) return;
    navigation.navigate('Info',{link:title.link,provider:provider.value,poster:title.image||undefined});
  },[provider.value,navigation]);
  const save = useCallback((title:RoomTitle)=>{
    if (!providerKey) return;
    const next = toggleRoomTitle(latestSaved.current,room.id,providerKey,title);
    try {
      mainStorage.setString(SAVED_KEY,JSON.stringify(next));
      latestSaved.current=next;
      setSaved(next);
    } catch {
      Toast.show('Could not save this room shelf',Toast.SHORT);
    }
  },[providerKey,room.id]);
  const renderItem = useCallback<ListRenderItem<RoomTitle>>(({item})=> (
    <RoomPoster title={item} width={posterWidth} accent={room.accent} surface={room.surface}
      saved={savedLinks.has(item.link)} onOpen={open} onSave={save}/>
  ),[posterWidth,room.accent,room.surface,savedLinks,open,save]);

  const status = !providerKey
    ? 'Choose a browsable provider on Home to discover titles.'
    : filter === 'saved'
      ? `${roomSaved.length} saved ${roomSaved.length===1?'title':'titles'} for this provider. Playback availability may change.`
      : !rows.length
        ? 'No catalogue has loaded for this provider yet. Return to Home to load it.'
        : matches.limited
          ? `Showing up to ${matches.titles.length} matches from the loaded catalogue. More titles may exist.`
          : `${matches.titles.length} ${matches.titles.length===1?'match':'matches'} in the loaded catalogue.${isPartial?' Some category rows are incomplete.':''}`;

  const header = (
    <>
      <View style={[styles.roomHero,{height:isTV?270:246,backgroundColor:room.surface,borderColor:room.accent+'55'}]}>
        <View accessible={false} pointerEvents="none" style={StyleSheet.absoluteFill}><CinemaRoomArt roomId={room.id}/></View>
        <LinearGradient colors={['#03060C65','#03060C20',room.background]} locations={[0,.4,1]} style={StyleSheet.absoluteFill}/>
        <View style={{position:'absolute',top:13,left:13,right:13,flexDirection:'row',alignItems:'center'}}>
          <BackButton onPress={()=>navigation.goBack()} accent={room.accent} label="Back to Cinema Rooms"/>
          <View style={{marginLeft:12,backgroundColor:'#09090BC5',paddingHorizontal:12,paddingVertical:8,borderRadius:20,borderWidth:1,borderColor:room.accent+'75'}}>
            <AppText role="labelSmall" style={{color:room.accent,fontWeight:'700',letterSpacing:2}}>ROOM {room.number}</AppText>
          </View>
        </View>
        <View style={{position:'absolute',bottom:20,left:18,right:18}}>
          <AppText role="labelSmall" style={{color:room.accent,fontWeight:'700',letterSpacing:3}}>{room.subtitle}</AppText>
          <AppText role="headlineLarge" style={styles.screenTitle}>{room.name}</AppText>
        </View>
      </View>
      <AppText role="bodyMedium" style={[styles.body,{marginTop:18,marginBottom:14,maxWidth:750}]}>{room.description}</AppText>
      <View style={{flexDirection:'row',alignItems:'center',marginBottom:18}}>
        <MaterialCommunityIcons name={providerKey?'check-circle-outline':'information-outline'} size={17} color={room.accent}/>
        <AppText role="labelMedium" numberOfLines={1} style={{color:room.accent,marginLeft:7,flex:1}}>
          {providerKey ? `Catalogue: ${provider.display_name||provider.value}` : 'No active provider'}
        </AppText>
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:18}}>
        {([['all','All'],['movie','Films'],['series','Series'],['saved','Saved']] as const).map(([key,label])=> (
          <FilterChip key={key} label={label} filter={key} active={filter===key} accent={room.accent} onSelect={setFilter}/>
        ))}
      </View>
      <View style={{flexDirection:'row',alignItems:'center',marginBottom:6}}>
        <AppText role="titleLarge" style={{color:IVORY,fontWeight:'700',flex:1}}>{filter==='saved'?'Your room shelf':'Discover titles'}</AppText>
        <MaterialCommunityIcons name={filter==='saved'?'bookmark-outline':room.icon} color={room.accent} size={22}/>
      </View>
      <AppText role="bodySmall" style={{color:MUTED,marginBottom:18,lineHeight:19}}>{status}</AppText>
    </>
  );
  const emptyText = !providerKey
    ? 'Go to Home and choose or install a provider.'
    : filter==='saved'
      ? 'Save titles in this room to build your own shelf.'
      : filter!=='all'
        ? 'No titles with this media type in the room. Try All.'
        : 'No matching titles in the loaded catalogue. The room uses explicit genre metadata and category names, not guesses.';
  return (
    <TVFocusGuide autoFocus style={{flex:1,backgroundColor:room.background}}>
      <StatusBar style="light"/>
      <FlatList
        key={columns}
        testID="cinema-room-title-list"
        data={titles}
        numColumns={columns}
        keyExtractor={item=>item.link}
        renderItem={renderItem}
        ListHeaderComponent={header}
        columnWrapperStyle={{gap:GAP,justifyContent:'flex-start'}}
        extraData={savedLinks}
        initialNumToRender={isTV?15:8}
        maxToRenderPerBatch={isTV?15:8}
        windowSize={isTV?7:5}
        contentContainerStyle={{paddingTop:top+10,paddingLeft:left+side,paddingRight:right+side,paddingBottom:Math.max(bottom,tabInset)+34}}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={[styles.empty,{backgroundColor:room.surface,borderColor:room.accent+'30'}]}>
            <MaterialCommunityIcons name={room.icon} color={room.accent} size={38}/>
            <AppText role="titleMedium" style={{marginTop:12,color:IVORY,fontWeight:'700',textAlign:'center'}}>Nothing on this shelf yet</AppText>
            <AppText role="bodyMedium" style={{color:MUTED,textAlign:'center',lineHeight:22,marginTop:8}}>{emptyText}</AppText>
            <TVFocusable borderRadius={12} focusBorderColor={room.accent} accessibilityRole="button"
              accessibilityLabel={filter==='all'?'Return to Home':'Show all room matches'}
              onPress={()=>filter==='all'?navigation.popToTop():setFilter('all')}
              style={{borderRadius:12,backgroundColor:room.accent,marginTop:16,paddingVertical:12,paddingHorizontal:20}}>
              <AppText role="labelLarge" style={{color:room.background,fontWeight:'700'}}>{filter==='all'?'Return to Home':'See all matches'}</AppText>
            </TVFocusable>
          </View>
        }
      />
    </TVFocusGuide>
  );
}

const styles = StyleSheet.create({
  back:{height:48,width:48,borderRadius:12,backgroundColor:'#101016BB',borderWidth:1,borderColor:'#FFFFFF32',alignItems:'center',justifyContent:'center'},
  eyebrow:{color:COPPER,letterSpacing:2,fontWeight:'700'},
  screenTitle:{color:IVORY,fontWeight:'800',marginTop:4},
  body:{color:MUTED,lineHeight:23},
  galleryCard:{borderRadius:22,borderWidth:1,overflow:'hidden'},
  galleryNumber:{position:'absolute',top:15,left:15,borderRadius:20,paddingVertical:7,paddingHorizontal:12,backgroundColor:'#0A0B10C9',borderWidth:1,borderColor:'#FFFFFF35'},
  galleryBottom:{position:'absolute',left:18,right:18,bottom:15},
  galleryTitle:{fontWeight:'800',color:IVORY,marginTop:5,textShadowColor:'#000',textShadowRadius:8,textShadowOffset:{width:0,height:2}},
  roomHero:{borderRadius:22,borderWidth:1,overflow:'hidden'},
  empty:{borderRadius:20,borderWidth:1,padding:28,alignItems:'center',marginBottom:24},
  invalid:{flex:1,padding:24,justifyContent:'center'},
});
