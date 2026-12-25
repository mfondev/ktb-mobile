import { act } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { hideToast } from '@/components/ui/toast';
import { useHealthChoice } from '@/features/health/use-health';
import { queryClient } from '@/lib/query-client';
import { stopPartners } from '@/mock/partner';
import { resetSamples } from '@/mock/reset';
import { people } from '@/mock/seed';
import { usePreferences } from '@/stores/preferences';
import { useLogin } from '@/stores/session';

/** Puts the phone and the sample data back to the first day. */
export function freshPhone({ loggedIn = true, introSeen = true } = {}): void {
  queryClient.clear();
  hideToast();
  resetSamples();
  useHealthChoice.setState(useHealthChoice.getInitialState());
  usePreferences.setState({ introSeen, theme: 'system' });
  if (loggedIn) useLogin.getState().logIn(`sample-${people.ada}`, true);
  else useLogin.getState().logOut();
}
/** Lets the sample answers arrive and time pass. In steps, because the app only draws between two of them. */
export async function pass(ms = 60): Promise<void> {
  for (let left = ms; left > 0; left -= 250) await act(async () => { await jest.advanceTimersByTimeAsync(Math.min(left, 250)); });
}
export async function openApp(path: string): Promise<void> {
  await renderRouter('./src/app', { initialUrl: path });
  await pass(400);
}
/** The screens are already gone here. This stops what the sample people were still doing. */
export function closeApp(): void {
  stopPartners();
  queryClient.clear();
}
