import { router } from 'expo-router';
import { useEffect } from 'react';
import { usePreferences } from '@/stores/preferences';
import { useLogin } from '@/stores/session';

/** Decides where the app opens. The splash screen is still up, so nobody sees a screen that is not for them. */
export default function Start() {
  const loggedIn = useLogin((state) => state.token !== null);
  const hasProfile = useLogin((state) => state.hasProfile);
  const introSeen = usePreferences((state) => state.introSeen);
  const home = loggedIn ? (hasProfile ? '/today' : '/welcome') : introSeen ? '/login' : '/onboarding';
  useEffect(() => {
    // A moment later, because the router loses a redirect while it is still adding and removing screens.
    const timer = setTimeout(() => router.replace(home), 0);
    return () => clearTimeout(timer);
  }, [home]);
  return null;
}
