import { Stack } from 'expo-router';
import { useStackOptions } from '@/theme/navigation';

export const unstable_settings = { anchor: 'chat/index' };
export default function ChatLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="chat/index" options={{ title: 'Chat', headerLargeTitle: true }} />
      <Stack.Screen name="partners" options={{ title: 'Partners' }} />
    </Stack>
  );
}
