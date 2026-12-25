/** KTB's own illustrations: flat plates and bars in the theme's colours. They only decorate. */
import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useColours } from '@/theme';

function Frame({ children, height }: { children: ReactNode; height: number }) {
  return <Svg width={height * 2} height={height} viewBox="0 0 240 120" accessible={false} importantForAccessibility="no-hide-descendants">{children}</Svg>;
}
const plate = (x: number, h: number, fill: string) => <Rect key={`${x}`} x={x} y={60 - h / 2} width={13} height={h} rx={4} fill={fill} />;

export type ArtName = 'bar' | 'rack' | 'food' | 'progress' | 'chat' | 'together' | 'photo';
/** `bar` a loaded bar, `rack` a bar waiting for its first plate, and so on. One per empty screen. */
export function Art({ name, height = 104 }: { name: ArtName; height?: number }) {
  const { plate: people, food, done, edge, line, sunken, iron, onIron } = useColours();
  const colour = { ...people, yellow: food, green: done };
  if (name === 'bar')
    return <Frame height={height}><Rect x={8} y={56} width={224} height={8} rx={3} fill={edge} />{plate(34, 92, colour.red)}{plate(50, 74, colour.blue)}{plate(66, 48, colour.yellow)}{plate(193, 92, colour.red)}{plate(177, 74, colour.blue)}{plate(161, 48, colour.yellow)}</Frame>;
  if (name === 'rack')
    return (
      <Frame height={height}>
        <Rect x={8} y={42} width={224} height={8} rx={3} fill={edge} />
        {[72, 160].map((x) => <Path key={x} d={`M${x} 114V38M${x} 58H${x + 14}V46M${x - 16} 114H${x + 16}`} stroke={iron} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        <Circle cx={204} cy={88} r={26} fill={colour.red} /><Circle cx={204} cy={88} r={17} fill="none" stroke={sunken} strokeWidth={2} opacity={0.6} /><Circle cx={204} cy={88} r={6} fill={sunken} />
      </Frame>
    );
  if (name === 'together')
    return (
      <Frame height={height}>
        {plate(20, 88, colour.red)}{plate(207, 88, colour.blue)}
        <Rect x={4} y={56} width={232} height={8} rx={3} fill={edge} />
        <Rect x={38} y={44} width={164} height={32} rx={9} fill={iron} /><Path d="M47 44H118V76H47a9 9 0 0 1-9-9V53a9 9 0 0 1 9-9z" fill={colour.red} /><Path d="M150 44H193a9 9 0 0 1 9 9V67a9 9 0 0 1-9 9H150z" fill={colour.blue} />
      </Frame>
    );
  if (name === 'food')
    return (
      <Frame height={height}>
        <Circle cx={120} cy={60} r={54} fill={iron} /><Circle cx={120} cy={60} r={42} fill={sunken} />
        <Path d="M88 62C88 38 106 28 124 30C142 32 146 46 138 58C130 70 104 82 88 62Z" fill="#d9592a" />
        <Path d="M96 56l8-3M108 44l7 4M120 40l6-4M104 64l8 2M120 58l8-3M130 46l5 3" stroke="#f4a05c" strokeWidth={3} strokeLinecap="round" />
        <Path d="M126 82a13 9 0 1 0 26 0a13 9 0 1 0-26 0M108 88a12 8 0 1 0 24 0a12 8 0 1 0-24 0" fill={colour.yellow} /><Circle cx={150} cy={62} r={9} fill={colour.green} />
        {[42, 192].map((x) => <Rect key={x} x={x} y={16} width={7} height={88} rx={3.5} fill={edge} />)}
      </Frame>
    );
  if (name === 'progress')
    return <Frame height={height}>{[34, 48, 44, 66, 82].map((h, index) => <Rect key={h} x={48 + index * 30} y={106 - h} width={22} height={h} rx={4} fill={[colour.blue, colour.yellow, colour.green, colour.red, colour.blue][index]} />)}<Rect x={36} y={106} width={168} height={6} rx={3} fill={edge} /></Frame>;
  if (name === 'photo')
    return (
      <Frame height={height}>
        <Rect x={52} y={14} width={62} height={92} rx={8} fill={sunken} stroke={line} strokeWidth={3} /><Rect x={126} y={14} width={62} height={92} rx={8} fill={sunken} stroke={line} strokeWidth={3} />
        {[83, 157].map((x, index) => <Path key={x} d={`M${x} 32a10 10 0 1 0 .1 0M${x - 17 - index * 2} 90V68C${x - 17 - index * 2} 58 ${x - 10} 56 ${x} 56S${x + 17 + index * 2} 58 ${x + 17 + index * 2} 68V90`} fill={index ? colour.green : edge} />)}
      </Frame>
    );
  return <Frame height={height}><Rect x={36} y={18} width={104} height={42} rx={12} fill={colour.red} /><Path d="M54 56V74L72 58Z" fill={colour.red} /><Rect x={100} y={58} width={104} height={42} rx={12} fill={iron} /><Path d="M186 96V114L168 98Z" fill={iron} /><Path d="M56 34H120M56 45H98M120 74H184M120 85H160" stroke={onIron} strokeWidth={4} strokeLinecap="round" opacity={0.75} /></Frame>;
}
