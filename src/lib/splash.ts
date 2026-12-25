import * as SplashScreen from 'expo-splash-screen';

let hidden = false;
/** Takes the splash screen away, once the first real screen has been laid out. */
export function hideSplash(): void {
  if (hidden) return;
  hidden = true;
  SplashScreen.hide();
}
