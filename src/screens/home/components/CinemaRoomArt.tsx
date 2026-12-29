import React, {memo} from 'react';
import Svg, {
  Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop,
} from 'react-native-svg';
import type {CinemaRoomId} from '../../../lib/cinemaRooms/model';

const SeatRows = ({color, stroke}: {color: string; stroke: string}) => (
  <G>
    {[0, 1, 2].map(row => (
      <G key={row} opacity={0.62 + row * 0.17} transform={`translate(0 ${row * 43})`}>
        {Array.from({length: 10}, (_, index) => {
          const x = index * 104 - 20 + (row % 2) * 51;
          return <Path key={index} d={`M ${x} 414 q 0 -15 16 -15 h 63 q 16 0 16 15 v 31 h -95 Z`} fill={color} stroke={stroke} strokeWidth={1.2} />;
        })}
      </G>
    ))}
  </G>
);

const Horror = () => (
  <>
    <Defs>
      <LinearGradient id="hRoom" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#08060D" /><Stop offset="0.56" stopColor="#481225" /><Stop offset="1" stopColor="#13080E" /></LinearGradient>
      <RadialGradient id="hScreen" cx="0.5" cy="0.56" rx="0.64" ry="0.7"><Stop offset="0" stopColor="#E94D50" /><Stop offset="0.46" stopColor="#7D263D" /><Stop offset="1" stopColor="#160F25" /></RadialGradient>
      <LinearGradient id="hCurtain" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#17070F" /><Stop offset="0.24" stopColor="#69203C" /><Stop offset="0.52" stopColor="#A62E4C" /><Stop offset="0.76" stopColor="#3B1022" /><Stop offset="1" stopColor="#150810" /></LinearGradient>
      <RadialGradient id="hMoon"><Stop offset="0" stopColor="#FFE5C8" /><Stop offset="1" stopColor="#F18275" /></RadialGradient>
    </Defs>
    <Rect width="1000" height="520" fill="url(#hRoom)" />
    <Rect x="205" y="76" width="590" height="313" rx="8" fill="#1A0915" stroke="#B35367" strokeWidth="3" />
    <Rect x="218" y="88" width="564" height="289" rx="5" fill="url(#hScreen)" />
    <Circle cx="525" cy="199" r="79" fill="url(#hMoon)" />
    <Path d="M218 323 Q300 265 371 296 T514 311 Q603 270 782 297 V377 H218 Z" fill="#46152C" />
    <Path d="M218 355 Q400 306 510 344 Q636 313 782 347 V377 H218Z" fill="#1A1426" />
    <Path d="M464 346 L464 265 L477 251 L477 225 L491 243 L505 225 L505 260 L520 275 V347 Z M548 348 V275 L560 258 L578 275 V348 Z" fill="#190D1B" />
    <Path d="M0 0 L306 0 Q296 186 156 267 Q117 306 134 520 H0Z" fill="url(#hCurtain)" />
    <Path d="M1000 0 L694 0 Q704 186 844 267 Q883 306 866 520 H1000Z" fill="url(#hCurtain)" />
    <Path d="M0 0 H1000 V50 Q860 105 735 44 Q500 105 265 44 Q140 105 0 50Z" fill="#4E1328" stroke="#A74D60" strokeWidth="2" />
    {[35, 78, 124, 170, 215, 260].map(x => <G key={x} opacity=".64"><Path d={`M${x} 10 Q ${x - 42} 150 ${Math.max(17, x - 115)} 264 Q ${x - 120} 350 ${Math.max(12, x - 107)} 520`} fill="none" stroke="#D05871" strokeWidth="1.4" /><Path d={`M${1000-x} 10 Q ${1042-x} 150 ${1000-Math.max(17, x - 115)} 264 Q ${1120-x} 350 ${1000-Math.max(12, x - 107)} 520`} fill="none" stroke="#D05871" strokeWidth="1.4" /></G>)}
    <Path d="M0 390 H1000" stroke="#B24B55" strokeWidth="2" opacity=".8" />
    <SeatRows color="#240D1B" stroke="#7B3449" />
  </>
);

const Retro = () => (
  <>
    <Defs>
      <LinearGradient id="rRoom" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#1B0D12" /><Stop offset="0.5" stopColor="#754127" /><Stop offset="1" stopColor="#1E101A" /></LinearGradient>
      <LinearGradient id="rGold" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FDE6A7" /><Stop offset="0.48" stopColor="#C18545" /><Stop offset="1" stopColor="#704227" /></LinearGradient>
      <RadialGradient id="rScreen"><Stop offset="0" stopColor="#F7D5A0" /><Stop offset="1" stopColor="#77493D" /></RadialGradient>
    </Defs>
    <Rect width="1000" height="520" fill="url(#rRoom)" />
    {[0,1,2,3].map(i => <Path key={i} d={`M ${120+i*30} 413 V 210 Q ${120+i*30} ${12+i*21} 500 ${8+i*25} Q ${880-i*30} ${12+i*21} ${880-i*30} 210 V 413`} stroke={i%2 ? '#B47946' : '#F3CC88'} strokeWidth={i===0?8:2.5} fill="none" />)}
    <Rect x="259" y="136" width="482" height="253" rx="8" fill="#291B19" stroke="url(#rGold)" strokeWidth="6" />
    <Rect x="273" y="150" width="454" height="225" rx="3" fill="url(#rScreen)" />
    <Circle cx="500" cy="238" r="68" fill="#F7C988" />
    <Path d="M273 335 L339 288 L404 331 L464 266 L541 330 L604 277 L727 336 V375 H273Z" fill="#51332B" />
    <Path d="M273 349 Q410 318 500 347 T727 341 V375 H273Z" fill="#302228" />
    <G opacity=".8" fill="#FFE4A5">{Array.from({length:24}, (_,i) => <Circle key={i} cx={182+i*27.7} cy="110" r="2.5" />)}</G>
    {[74,926].map(x => <G key={x}><Path d={`M${x-15} 55 h30 v326 h-30Z`} fill="#271623" /><Path d={`M${x-5} 66 h10 v310 h-10Z`} fill="url(#rGold)" /><Circle cx={x} cy="180" r="14" fill="#FFD082" /><Ellipse cx={x} cy="180" rx="31" ry="22" fill="#F4BC68" opacity=".16" /></G>)}
    <Path d="M0 390 H1000" stroke="#C69252" strokeWidth="3" />
    <SeatRows color="#31201D" stroke="#B18253" />
    <Path d="M490 414 L510 414 L545 520 H455 Z" fill="#795234" opacity=".8" />
  </>
);

const SciFi = () => (
  <>
    <Defs>
      <LinearGradient id="sRoom" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#040817" /><Stop offset=".57" stopColor="#153C64" /><Stop offset="1" stopColor="#051324" /></LinearGradient>
      <RadialGradient id="sSky"><Stop offset="0" stopColor="#194971" /><Stop offset="1" stopColor="#030E23" /></RadialGradient>
      <RadialGradient id="sPlanet" cx=".32" cy=".28" rx=".8" ry=".8"><Stop offset="0" stopColor="#B6E3FD" /><Stop offset=".42" stopColor="#5B9FD4" /><Stop offset="1" stopColor="#142D66" /></RadialGradient>
    </Defs>
    <Rect width="1000" height="520" fill="url(#sRoom)" />
    <Path d="M40 392 L170 54 H830 L960 392Z" fill="#081426" stroke="#3D8CA9" strokeWidth="3" />
    <Path d="M141 389 L228 75 H772 L859 389Z" fill="#091B36" stroke="#5BBBD1" strokeWidth="3" />
    <Rect x="241" y="91" width="518" height="272" rx="8" fill="url(#sSky)" />
    {Array.from({length:42}, (_,i) => <Circle key={i} cx={258 + (i*137)%478} cy={106 + (i*61)%239} r={i%7===0?1.7:.75} fill="#D3F1FF" opacity={.36+(i%4)*.16} />)}
    <Ellipse cx="520" cy="227" rx="147" ry="22" transform="rotate(-21 520 227)" fill="none" stroke="#88D6FF" strokeWidth="8" opacity=".5" />
    <Circle cx="520" cy="227" r="88" fill="url(#sPlanet)" />
    <Path d="M436 206 Q523 157 599 227 M433 226 Q525 184 606 245 M448 264 Q536 225 585 279" fill="none" stroke="#B4E5FD" strokeWidth="2" opacity=".36" />
    <Path d="M386 266 Q500 284 654 190" stroke="#ADE6FC" strokeWidth="7" fill="none" opacity=".75" />
    {[0,1,2,3].map(i => <G key={i}><Path d={`M ${36+i*36} 390 L ${143+i*27} 26`} stroke="#5AC0E4" strokeWidth="2" opacity=".75" /><Path d={`M ${964-i*36} 390 L ${857-i*27} 26`} stroke="#5AC0E4" strokeWidth="2" opacity=".75" /></G>)}
    <Path d="M210 376 H790 L807 390 H193 Z" fill="#0A152B" stroke="#80D2EB" strokeWidth="2" />
    <SeatRows color="#0A192D" stroke="#346C8C" />
    <Polygon points="483,397 517,397 554,520 446,520" fill="#163649" />
    <Path d="M483 397 L446 520 M517 397 L554 520" stroke="#74CFFF" strokeWidth="2" opacity=".7" />
  </>
);

/** Original, resolution-independent theatre illustrations. No media assets or network fetch. */
const CinemaRoomArt = memo(({roomId}: {roomId: CinemaRoomId}) => (
  <Svg width="100%" height="100%" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" focusable={false}>
    {roomId === 'midnight-horror' ? <Horror /> : roomId === 'retro-bollywood' ? <Retro /> : <SciFi />}
  </Svg>
));
export default CinemaRoomArt;
