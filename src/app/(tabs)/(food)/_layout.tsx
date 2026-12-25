import { Stack } from 'expo-router';
import { useStackOptions } from '@/theme/navigation';

export default function FoodLayout() {
  return <Stack screenOptions={useStackOptions()}><Stack.Screen name="food" options={{ title: 'Food', headerLargeTitle: true }} /></Stack>;
}
