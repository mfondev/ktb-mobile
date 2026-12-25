import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { type Colours, fonts, useColours } from '@/theme';

const looks = StyleSheet.create({
  hero: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 43, letterSpacing: -0.6 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 34, letterSpacing: -0.4 },
  heading: { fontFamily: fonts.heading, fontSize: 21, lineHeight: 26, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24 },
  strong: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23 },
  small: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  figure: { fontFamily: fonts.figure, fontSize: 30, lineHeight: 35, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  giant: { fontFamily: fonts.figure, fontSize: 56, lineHeight: 62, letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
});
export type Look = keyof typeof looks;
type Shade = keyof Omit<Colours, 'plate' | 'onPlate'>;
/** Very large type stops growing first, so a big number never pushes its own label off the screen. */
const most: Partial<Record<Look, number>> = { hero: 1.35, title: 1.5, figure: 1.4, giant: 1.25 };

export interface KtbTextProps extends TextProps {
  look?: Look;
  /** A colour of the theme. Use `style` for a plate colour. */
  shade?: Shade;
}
export function Text({ look = 'body', shade = 'ink', style, ...props }: KtbTextProps) {
  const colours = useColours();
  const heading = look === 'hero' || look === 'title' || look === 'heading';
  return <NativeText accessibilityRole={heading ? 'header' : undefined} maxFontSizeMultiplier={most[look] ?? 2} {...props} style={[looks[look], { color: colours[shade] }, style]} />;
}
