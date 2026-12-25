import { Stack } from 'expo-router';
import { useStackOptions } from '@/theme/navigation';

export const unstable_settings = { anchor: 'train' };
export default function TrainLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="train" options={{ title: 'Train', headerLargeTitle: true }} />
      <Stack.Screen name="library" options={{ title: 'Exercises' }} />
      <Stack.Screen name="history" options={{ title: 'History' }} />
      <Stack.Screen name="bests" options={{ title: 'Personal bests' }} />
      <Stack.Screen name="exercise/[id]" options={{ title: '' }} />
    </Stack>
  );
}
