import type { NativeStackNavigationOptions } from 'expo-router';
import { Platform } from 'react-native';
import { fonts, hasGlass, radius, useColours } from './index';

/** Native headers in KTB's type. iOS 26 draws its own glass, older iPhones get blur, and Android a solid bar. */
export function useStackOptions(): NativeStackNavigationOptions {
  const colours = useColours();
  const ios = Platform.OS === 'ios';
  return {
    headerTintColor: colours.ink,
    headerTitleStyle: { fontFamily: fonts.bold, fontSize: 17, color: colours.ink },
    headerLargeTitleStyle: { fontFamily: fonts.heading, fontSize: 34, color: colours.ink },
    headerBackButtonDisplayMode: 'minimal',
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    contentStyle: { backgroundColor: colours.chalk },
    ...(ios ? { headerTransparent: true, ...(hasGlass ? {} : { headerBlurEffect: 'systemChromeMaterial' as const }) } : { headerStyle: { backgroundColor: colours.chalk } }),
  };
}

/** A native sheet for a short task. Its height follows its contents. */
export function useSheetOptions(detents: 'fitToContents' | number[] = 'fitToContents'): NativeStackNavigationOptions {
  const colours = useColours();
  return {
    presentation: 'formSheet',
    headerShown: false,
    sheetAllowedDetents: detents,
    sheetGrabberVisible: true,
    sheetCornerRadius: hasGlass ? undefined : radius.sheet,
    contentStyle: { backgroundColor: colours.surface },
  };
}
