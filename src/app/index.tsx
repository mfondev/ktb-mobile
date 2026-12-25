import { Redirect } from 'expo-router';
import { usePreferences } from '@/stores/preferences';
import { useLogin } from '@/stores/session';

/** Decides where the app opens. The splash screen is still up, so nobody sees a screen that is not for them. */
export default function Start() {
  const loggedIn = useLogin((state) => state.token !== null);
  const hasProfile = useLogin((state) => state.hasProfile);
  const introSeen = usePreferences((state) => state.introSeen);
  if (loggedIn) return <Redirect href={hasProfile ? '/today' : '/welcome'} />;
  return <Redirect href={introSeen ? '/login' : '/onboarding'} />;
}
