import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

/** The colour of the phone's own icons over one screen. It lets go when another screen opens on top. */
export function ScreenStatusBar({ style }: { style: 'light' | 'dark' }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}
