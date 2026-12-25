import Svg, { Path } from 'react-native-svg';
import { useColours } from '@/theme';
import { type IconName, iconPaths } from './icon-paths';

export type { IconName };
/** Icons only decorate. The control around one carries the words for a screen reader. */
export function Icon({ name, size = 22, colour, filled = false, weight = 2.25 }: { name: IconName; size?: number; colour?: string; filled?: boolean; weight?: number }) {
  const { ink } = useColours();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no-hide-descendants">
      <Path d={iconPaths[name]} stroke={colour ?? ink} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" fill={filled ? (colour ?? ink) : 'none'} />
    </Svg>
  );
}
