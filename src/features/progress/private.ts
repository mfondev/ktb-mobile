import * as ScreenCapture from 'expo-screen-capture';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

const key = 'body-photos';
/** While body photos are on the screen, the phone's app switcher shows a blurred picture (iPhone) or an empty one (Android). */
export function usePrivateScreen(): void {
  useFocusEffect(useCallback(() => {
    // Some simulators cannot do this. The screen still works there.
    const quiet = (act: Promise<void>) => void act.catch(() => undefined);
    quiet(Platform.OS === 'ios' ? ScreenCapture.enableAppSwitcherProtectionAsync(0.9) : ScreenCapture.preventScreenCaptureAsync(key));
    return () => quiet(Platform.OS === 'ios' ? ScreenCapture.disableAppSwitcherProtectionAsync() : ScreenCapture.allowScreenCaptureAsync(key));
  }, []));
}
