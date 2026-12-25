import { Stack } from 'expo-router';
import { useStackOptions } from '@/theme/navigation';

export default function TodayLayout() {
  return <Stack screenOptions={useStackOptions()}><Stack.Screen name="today" options={{ title: 'Today', headerLargeTitle: true }} /></Stack>;
}
