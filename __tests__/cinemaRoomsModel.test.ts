import {
  buildRoomMatches,CINEMA_ROOMS,filterRoomTitles,MAX_ROOM_MATCHES,MAX_SAVED_TITLES,
  parseSavedRoomTitles,providerRoomKey,roomById,savedForRoom,toggleRoomTitle,
} from '../src/lib/cinemaRooms/model';
import type {Post} from '../src/lib/providers/types';
import type {HomePageData} from '../src/lib/getHomepagedata';

const post=(title:string,extra:Partial<Post>={}):Post=>({title,link:title,image:'https://example.invalid/poster.jpg',...extra});
const row=(title:string,Posts:Post[]):HomePageData=>({title,filter:title,Posts});

describe('Cinema Rooms catalogue rules and saved shelves',()=>{
  it('uses real typed genre/category metadata rather than guessing from titles',()=>{
    const rows=[row('Trending',[post('horror in title only'),post('Night',{genres:['Horror'],type:'movie'}),post('Space',{genres:['Science Fiction'],type:'series'})]),
      row('Latest Horror Movies',[post('Night'),post('Fright'),post('Other',{provider:'different'})]),
      row('Horror and Comedy',[post('Mixed')]),row('Sci-Fi',[post('Galaxy')])];
    const horror=buildRoomMatches('midnight-horror',rows,'sample');
    expect(horror.titles.map(p=>p.title)).toEqual(['Night','Fright']);
    expect(buildRoomMatches('beyond-earth',rows,'sample').titles.map(p=>p.title)).toEqual(['Space','Galaxy']);
    expect(filterRoomTitles(horror.titles,'movie').map(p=>p.title)).toEqual(['Night']);
    expect(filterRoomTitles(horror.titles,'series')).toEqual([]);
  });
  it('retro requires Hindi/Bollywood context and an older year or explicit classics label',()=>{
    const rows=[row('Bollywood Movies',[post('Old',{year:1978}),post('New',{year:2026}),post('Unknown year')]),
      row('Classic Bollywood',[post('Unspecified classic'),post('Modern mislabeled',{year:2020})]),
      row('Classic movies',[post('Old foreign film',{year:1980})]),
      row('Trending',[post('Hindi title',{tag:'Hindi',year:1998}),post('Classic in title',{year:1984})])];
    expect(buildRoomMatches('retro-bollywood',rows,'sample').titles.map(p=>p.title)).toEqual(['Old','Unspecified classic','Hindi title']);
  });
  it('does not invent titles or include another provider; caps shelf and sanitizes poster URL',()=>{
    expect(buildRoomMatches('midnight-horror',[],'sample')).toEqual({titles:[],limited:false});
    expect(buildRoomMatches('midnight-horror',[row('Horror',[post('A')])],'')).toEqual({titles:[],limited:false});
    const posts=Array.from({length:MAX_ROOM_MATCHES+10},(_,i)=>post('Film '+i,{image:'file:///secret'}));
    const matches=buildRoomMatches('midnight-horror',[row('Horror',posts)],'sample');
    expect(matches.titles).toHaveLength(MAX_ROOM_MATCHES);
    expect(matches.limited).toBe(true);
    expect(matches.titles[0].image).toBe('');
  });
  it('keeps saved titles source- and room-scoped without storing provider auth or previews',()=>{
    const one=providerRoomKey({value:'same',source:{author:'first',url:'https://example.invalid/first'}});
    const two=providerRoomKey({value:'same',source:{author:'second',url:'https://example.invalid/second'}});
    const first=post('Saved Film',{provider:'same',previewHeaders:{Authorization:'not stored'}});
    const saved=toggleRoomTitle([],'midnight-horror',one,first);
    expect(saved).toHaveLength(1);
    expect(JSON.stringify(saved)).not.toContain('Authorization');
    expect(savedForRoom(saved,'beyond-earth',one)).toEqual([]);
    expect(savedForRoom(saved,'midnight-horror',two)).toEqual([]);
    expect(parseSavedRoomTitles(JSON.stringify(saved))).toEqual(saved);
    expect(toggleRoomTitle(saved,'midnight-horror',one,first)).toEqual([]);
    expect(parseSavedRoomTitles('bad json')).toEqual([]);
    expect(parseSavedRoomTitles(JSON.stringify([{roomId:'other',title:'Fake'}]))).toEqual([]);
    let bounded=saved;
    for(let i=0;i<MAX_SAVED_TITLES+4;i++) bounded=toggleRoomTitle(bounded,'beyond-earth',one,post('Star '+i));
    expect(bounded.length).toBe(MAX_SAVED_TITLES);
  });
  it('supports exactly the original three room designs, rejecting unknown room IDs',()=>{
    expect(CINEMA_ROOMS.map(r=>r.id)).toEqual(['midnight-horror','retro-bollywood','beyond-earth']);
    expect(roomById('unknown')).toBeUndefined();
  });
});
