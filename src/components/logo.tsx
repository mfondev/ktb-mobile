import Svg, { Path } from 'react-native-svg';
import { useColours } from '@/theme';

/** The KTB mark, drawn on a 215 by 100 grid. */
export const markPath =
  'M0 0H20V38L41 0H64L40 42L66 100H43L26 62L20 72V100H0ZM74 0H136V20H115V100H95V20H74ZM148 0H184C201 0 211 10 211 26C211 37 206 45 198 48C209 51 215 60 215 72C215 90 204 100 186 100H148ZM168 18V40H181C187 40 191 36 191 29C191 22 187 18 181 18ZM168 57V82H183C190 82 194 77 194 69.500C194 61.500 190 57 183 57Z';

export function Logo({ height = 28, colour }: { height?: number; colour?: string }) {
  const { ink } = useColours();
  return (
    <Svg width={height * 2.15} height={height} viewBox="0 0 215 100" accessibilityLabel="KTB" accessibilityRole="image">
      <Path d={markPath} fill={colour ?? ink} fillRule="evenodd" />
    </Svg>
  );
}
