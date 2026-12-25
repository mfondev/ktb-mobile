import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { IconButton } from '@/components/ui/button';
import { ToastHost } from '@/components/ui/toast';
import { usePendingLink } from '@/features/account/pending-link';
import { useSync } from '@/features/workouts/sync';
import { queryClient, refreshOnReturn } from '@/lib/query-client';
import { watchConnection } from '@/stores/connection';
import { usePreferences } from '@/stores/preferences';
import { useLogin } from '@/stores/session';
import { fontFiles, useColours, useNavigationTheme, useThemeChoice, watchAccess } from '@/theme';
import { useSheetOptions, useStackOptions } from '@/theme/navigation';

export { ErrorBoundary } from '@/components/error-screen';

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 200 });

/** The phone's settings, such as Reduce Motion, must be known before the first animation. */
function useAccessReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    void watchAccess().then((stopWatching) => {
      if (gone) return stopWatching();
      stop = stopWatching;
      setReady(true);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return ready;
}

/** For a screen that a link opened. There is nothing to go back to, so it leads to Today. */
const HomeButton = () => <IconButton icon="x" label="Close" onPress={() => router.replace('/')} />;

function Screens() {
  const loggedIn = useLogin((state) => state.token !== null);
  const hasProfile = useLogin((state) => state.hasProfile);
  const introSeen = usePreferences((state) => state.introSeen);
  // Where someone belongs when a screen is not, or is no longer, for them. A login that runs out leads here too.
  // The tabs load each other as soon as they open, so they are only opened from a screen that is already there.
  const home = loggedIn ? (hasProfile ? 'index' : 'welcome') : introSeen ? 'login' : 'onboarding';
  const options = useStackOptions();
  const sheet = useSheetOptions();
  const tallSheet = useSheetOptions([1]);
  const theme = useNavigationTheme();
  useSync();
  usePendingLink(loggedIn && hasProfile);
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Stack screenOptions={({ navigation, route }) => (navigation.getState().routes[0]?.key === route.key ? { ...options, headerLeft: HomeButton } : options)}>
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} />
        <Stack.Protected guard={!loggedIn} redirectTo={home}>
          <Stack.Screen name="login" options={{ headerShown: false, animation: 'none', gestureEnabled: false }} />
          <Stack.Screen name="verify" options={{ title: '' }} />
        </Stack.Protected>
        <Stack.Protected guard={loggedIn && !hasProfile} redirectTo={home}>
          <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={loggedIn && hasProfile} redirectTo={home}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back', animation: 'fade' }} />
          <Stack.Screen name="workout/new" options={{ title: 'New workout' }} />
          <Stack.Screen name="workout/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="together/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="together/summary/[id]" options={{ title: '', gestureEnabled: false }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
          <Stack.Screen name="meal/add" options={{ title: 'Add a meal' }} />
          <Stack.Screen name="meal/[id]" options={{ title: 'Meal' }} />
          <Stack.Screen name="invite/index" options={{ title: 'Your invite' }} />
          <Stack.Screen name="invite/partner/[token]" options={{ title: 'Partner invite' }} />
          <Stack.Screen name="invite/workout/[token]" options={{ title: 'Workout invite' }} />
          <Stack.Screen name="health" options={{ title: 'Apple Health' }} />
          <Stack.Screen name="settings/index" options={{ title: 'Settings' }} />
          <Stack.Screen name="settings/profile" options={{ title: 'Profile' }} />
          <Stack.Screen name="settings/blocked" options={{ title: 'Blocked people' }} />
          <Stack.Screen name="settings/delete" options={{ title: 'Delete account' }} />
          <Stack.Screen name="sheet/weight" options={sheet} />
          <Stack.Screen name="sheet/measurements" options={tallSheet} />
          <Stack.Screen name="sheet/dial" options={sheet} />
          <Stack.Screen name="sheet/plan" options={tallSheet} />
          <Stack.Screen name="sheet/rest" options={sheet} />
          <Stack.Screen name="sheet/note" options={sheet} />
          <Stack.Screen name="sheet/exercises" options={tallSheet} />
          <Stack.Screen name="sheet/new-exercise" options={tallSheet} />
          <Stack.Screen name="sheet/target" options={sheet} />
          <Stack.Screen name="sheet/food" options={tallSheet} />
          <Stack.Screen name="sheet/share-photo" options={sheet} />
          <Stack.Screen name="sheet/send-workout" options={sheet} />
          <Stack.Screen name="sheet/report" options={tallSheet} />
        </Stack.Protected>
        <Stack.Screen name="camera" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
        <Stack.Screen name="terms" options={{ title: 'Terms' }} />
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev" options={{ title: 'Developer menu' }} />
        </Stack.Protected>
      </Stack>
      <ToastHost />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts(fontFiles);
  const accessReady = useAccessReady();
  const { chalk } = useColours();
  useThemeChoice();
  useEffect(refreshOnReturn, []);
  useEffect(watchConnection, []);
  if ((!fontsReady && !fontError) || !accessReady) return null;
  return (
    <GestureHandlerRootView style={[styles.fill, { backgroundColor: chalk }]}>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <QueryClientProvider client={queryClient}>
          <Screens />
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
const styles = StyleSheet.create({ fill: { flex: 1 } });
