import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { useEffect } from 'react';
import { AccessibilityInfo, Appearance, Platform, useColorScheme } from 'react-native';
import { create } from 'zustand';
import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { usePreferences } from '@/stores/preferences';
import { type Colours, fonts, palettes } from './tokens';

export * from './tokens';

export const useIsDark = (): boolean => useColorScheme() === 'dark';
export const useColours = (): Colours => palettes[useIsDark() ? 'dark' : 'light'];

/** Whether this phone draws Liquid Glass. Some iOS 26 test versions have the look but not the API, so both are checked. */
export const hasGlass = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

interface Access {
  reduceMotion: boolean;
  reduceTransparency: boolean;
  screenReader: boolean;
}
/** What the person asked their phone for. Follows changes made while the app is open. */
export const useAccess = create<Access>(() => ({ reduceMotion: false, reduceTransparency: false, screenReader: false }));

export async function watchAccess(): Promise<() => void> {
  const [reduceMotion, reduceTransparency, screenReader] = await Promise.all([
    AccessibilityInfo.isReduceMotionEnabled(), AccessibilityInfo.isReduceTransparencyEnabled(), AccessibilityInfo.isScreenReaderEnabled(),
  ]);
  useAccess.setState({ reduceMotion, reduceTransparency, screenReader });
  const listeners = [
    AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => useAccess.setState({ reduceMotion: on })),
    AccessibilityInfo.addEventListener('reduceTransparencyChanged', (on) => useAccess.setState({ reduceTransparency: on })),
    AccessibilityInfo.addEventListener('screenReaderChanged', (on) => useAccess.setState({ screenReader: on })),
  ];
  return () => listeners.forEach((listener) => listener.remove());
}

/** Puts the chosen mode on the whole phone screen: KTB's own views, native tabs, sheets and the keyboard. */
export function useThemeChoice(): void {
  const theme = usePreferences((state) => state.theme);
  useEffect(() => Appearance.setColorScheme(theme === 'system' ? 'auto' : theme), [theme]);
}

/** KTB's colours and type for native headers and tabs. */
export function useNavigationTheme(): Theme {
  const dark = useIsDark();
  const colours = useColours();
  const base = dark ? DarkTheme : DefaultTheme;
  const face = (fontFamily: string) => ({ fontFamily, fontWeight: 'normal' as const });
  return {
    ...base,
    colors: { ...base.colors, primary: colours.ink, background: colours.chalk, card: colours.chalk, text: colours.ink, border: colours.line, notification: colours.plate.red },
    fonts: { regular: face(fonts.regular), medium: face(fonts.semibold), bold: face(fonts.bold), heavy: face(fonts.heading) },
  };
}
