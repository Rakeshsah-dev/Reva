import React from 'react';
import Svg, {Path} from 'react-native-svg';
export type AnimatedTabIconName = 'home' | 'search' | 'watchlist' | 'download' | 'settings';
const paths: Record<AnimatedTabIconName,string> = {
 home:'M3 5h18v14H3z M9 8l7 4-7 4z',
 search:'M10.5 3a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15 M16 16l5 5',
 watchlist:'M5 4h14v16l-7-4-7 4z M9 9h6',
 download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
 settings:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',
};
export function AnimatedTabIcon({name,active,color,size=24}:{name:AnimatedTabIconName;active:boolean;color:string;size?:number}) {
 return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={paths[name]} fill="none" stroke={color} strokeWidth={active?2.3:1.7} strokeLinecap="round" strokeLinejoin="round"/></Svg>;
}
