import { Stack } from 'expo-router';
import { useStackOptions } from '@/theme/navigation';

export const unstable_settings = { anchor: 'progress/index' };
export default function ProgressLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="progress/index" options={{ title: 'Progress', headerLargeTitle: true }} />
      <Stack.Screen name="progress/weight" options={{ title: 'Weight' }} />
      <Stack.Screen name="progress/photos" options={{ title: 'Body photos' }} />
      <Stack.Screen name="progress/compare" options={{ title: 'Compare' }} />
      <Stack.Screen name="progress/measurements" options={{ title: 'Measurements' }} />
    </Stack>
  );
}
