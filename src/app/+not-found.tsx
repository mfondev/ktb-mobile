import { router, Stack } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Empty } from '@/components/ui/state';

export default function NotFound() {
  return (
    <Screen>
      <Stack.Screen options={{ title: '' }} />
      <Empty art="rack" title="Nothing here" action={<Button onPress={() => router.replace('/')}>Go to KTB</Button>}>This link is old or was not copied in full.</Empty>
    </Screen>
  );
}
