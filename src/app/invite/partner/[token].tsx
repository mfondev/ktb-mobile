import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/photo';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useProfile } from '@/features/data';
import { feel } from '@/lib/haptics';
import { acceptPartnerInvite, peekPartnerInvite } from '@/services/partners';

export default function PartnerInvite() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { id: me } = useProfile();
  const query = useQuery({ queryKey: ['partner-invite', token], queryFn: () => peekPartnerInvite(token) });
  const accept = useAct(() => acceptPartnerInvite(token), { refresh: [keys.partners, keys.chats, keys.dashboard], onDone: ({ conversation_id: id }) => { feel.done(); router.replace(id ? { pathname: '/chat/[id]', params: { id } } : '/partners'); } });
  const home = <Button onPress={() => router.replace('/today')}>Back to Today</Button>;
  return (
    <Screen>
      <Loaded query={query} skeleton={<Skeleton block={160} />}>
        {(person) => {
          if (!person) return <Empty art="together" title="This invite does not work any more" action={home}>Ask your friend for a new link or code.</Empty>;
          if (person.id === me) return <Empty art="together" title="This is your own invite" action={home}>Send it to a friend. It works on their phone.</Empty>;
          return (
            <View style={styles.wrap}>
              <Avatar name={person.name} colour={person.plate_colour} photo={person.avatar_id} size={112} />
              <Text look="hero" style={styles.middle}>Train with {person.name}?</Text>
              <Text shade="soft" style={styles.middle}>@{person.username}. You will see each other&apos;s shared workouts and can chat. Your weight, photos and food stay private.</Text>
              <View style={styles.buttons}><Button size="big" plate={person.plate_colour} busy={accept.isPending} onPress={() => accept.mutate()}>Become partners</Button><Button look="quiet" onPress={() => router.replace('/today')}>Not now</Button></View>
            </View>
          );
        }}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ wrap: { alignItems: 'center', gap: 16, paddingTop: 24 }, middle: { textAlign: 'center' }, buttons: { alignSelf: 'stretch', gap: 8, marginTop: 12 } });
