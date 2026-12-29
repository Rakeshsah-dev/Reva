import React from 'react';
import renderer,{act} from 'react-test-renderer';
import {CinemaRooms,CinemaRoom} from '../src/screens/home/CinemaRooms';
import CinemaRoomsEntry from '../src/screens/home/components/CinemaRoomsEntry';

const mockNavigate=jest.fn();
const mockBack=jest.fn();
jest.mock('../src/lib/storage',()=>({mainStorage:{getString:jest.fn(),setString:jest.fn()}}));
import {mainStorage as mockStorage} from '../src/lib/storage';
jest.mock('../src/lib/cinemaRooms/useCinemaCatalogue',()=>({useCinemaCatalogue:()=>({
  provider:{value:'sample',display_name:'Sample provider'},providerKey:'sample key',isPartial:false,
  rows:[{title:'Horror',filter:'horror',Posts:[{title:'A real film',link:'real',image:'',type:'movie',year:1997}]}],
})}));
jest.mock('../src/lib/tv/constants',()=>({isTV:false}));
jest.mock('../src/components/ui/Text',()=>require('react-native').Text);
jest.mock('../src/components/tv',()=>({
  TVFocusable:'TVFocusable',
  TVFocusGuide:({children}:any)=>children,
}));
jest.mock('../src/screens/home/components/CinemaRoomArt',()=> 'OriginalArt');
jest.mock('react-native-linear-gradient',()=>require('react-native').View);
jest.mock('@expo/vector-icons/MaterialCommunityIcons',()=> 'Icon');
jest.mock('expo-status-bar',()=>({StatusBar:'StatusBar'}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('../src/platform/feedback',()=>({Toast:{show:jest.fn(),SHORT:0}}));

const navigation={navigate:mockNavigate,goBack:mockBack,popToTop:jest.fn()} as any;
const findButton=(tree:renderer.ReactTestRenderer,label:string)=>tree.root.findAllByType('TVFocusable' as any).find(node=>node.props.accessibilityLabel===label)!;

describe('Cinema Rooms entry and customer flow',()=>{
  beforeEach(()=>{jest.clearAllMocks();});
  it('Home entry opens the gallery and gallery opens a room',()=>{
    let tree!:renderer.ReactTestRenderer;
    const enter=jest.fn();
    act(()=>{tree=renderer.create(<CinemaRoomsEntry onPress={enter}/>);});
    act(()=>findButton(tree,'Cinema Rooms').props.onPress());
    expect(enter).toHaveBeenCalledTimes(1);
    act(()=>tree.update(<CinemaRooms navigation={navigation} route={{} as any}/>));
    act(()=>findButton(tree,'Midnight Horror').props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('CinemaRoom',{roomId:'midnight-horror'});
    act(()=>tree.unmount());
  });
  it('opens real title details through existing route and saves to room shelf only',()=>{
    let tree!:renderer.ReactTestRenderer;
    act(()=>{tree=renderer.create(<CinemaRoom navigation={navigation}
      route={{params:{roomId:'midnight-horror'}} as any}/>);});
    const title=findButton(tree,'A real film');
    expect(title).toBeTruthy();
    act(()=>title.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('Info',{link:'real',provider:'sample',poster:undefined});
    act(()=>findButton(tree,'Save A real film to room shelf').props.onPress());
    expect(mockStorage.setString).toHaveBeenCalledWith('cinemaRoomsSavedV1',expect.stringContaining('A real film'));
    expect(findButton(tree,'Remove A real film from room shelf')).toBeTruthy();
    act(()=>findButton(tree,'Saved').props.onPress());
    expect(findButton(tree,'A real film')).toBeTruthy();
    act(()=>findButton(tree,'Remove A real film from room shelf').props.onPress());
    expect(mockStorage.setString).toHaveBeenLastCalledWith('cinemaRoomsSavedV1','[]');
    act(()=>tree.unmount());
  });
});
