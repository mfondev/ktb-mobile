import { router } from 'expo-router';

/** Closes a screen or a sheet. One that a link opened has nothing behind it, so it leads to Today. */
export function leave(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
