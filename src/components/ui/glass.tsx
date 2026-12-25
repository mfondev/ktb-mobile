import { BlurView } from 'expo-blur';
import { GlassView } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { hasGlass, useAccess, useColours, useIsDark } from '@/theme';

/**
 * A surface for controls that float above content. Liquid Glass on iOS 26, blur on older iPhones,
 * and a solid surface on Android or when the person asked for less transparency.
 */
export function Glass({ children, style, dark: forced }: { children: ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  const colours = useColours();
  const isDark = useIsDark();
  const dark = forced ?? isDark;
  const solid = useAccess((state) => state.reduceTransparency) || Platform.OS !== 'ios';
  if (solid) return <View style={[{ backgroundColor: forced ? '#1c1b17' : colours.surface, borderColor: forced ? '#3a372f' : colours.line }, styles.solid, style]}>{children}</View>;
  if (hasGlass) return <GlassView isInteractive colorScheme={dark ? 'dark' : 'light'} style={style}>{children}</GlassView>;
  return <BlurView intensity={70} tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={[styles.blur, style]}>{children}</BlurView>;
}
const styles = StyleSheet.create({ solid: { borderWidth: 1, elevation: 4 }, blur: { overflow: 'hidden' } });
