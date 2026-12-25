import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SplitBar } from '@/components/split-bar';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useProfile } from '@/features/data';
import { feel } from '@/lib/haptics';
import { joinByLink, peekSessionInvite } from '@/services/sessions';

export default function WorkoutInvite() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { plate_colour: mine } = useProfile();
  const query = useQuery({ queryKey: ['workout-invite', token], queryFn: () => peekSessionInvite(token) });
  const open = (id: string) => router.replace({ pathname: '/together/[id]', params: { id } });
  const join = useAct(() => joinByLink(token), { refresh: [keys.dashboard, keys.sessions], onDone: ({ id }) => { feel.heavy(); open(id); } });
  return (
    <Screen>
      <Loaded query={query} skeleton={<Skeleton block={160} />}>
        {(invite) => {
          if (!invite) return <Empty art="together" title="This workout is closed" action={<Button onPress={() => router.replace('/today')}>Back to Today</Button>}>It is full, finished, or the link was replaced.</Empty>;
          const lead = invite.lead?.plate_colour ?? 'blue';
          const own = lead === mine ? (mine === 'red' ? 'blue' : 'red') : mine;
          return (
            <View style={styles.wrap}>
              <Text look="hero">{invite.already_in ? 'You are already in' : `${invite.lead?.name ?? 'A partner'} saved you a side`}</Text>
              <SplitBar height={56} left={{ colour: own, fill: invite.already_in ? 0.5 : 0 }} right={{ colour: lead, fill: 0.5 }} label="Your side of the bar is free." />
              <Text shade="soft">{invite.name}, {invite.exercise_count} {invite.exercise_count === 1 ? 'exercise' : 'exercises'}. {invite.mode === 'live' ? 'You lift at the same time.' : 'You do it when it suits you.'}</Text>
              <View style={styles.buttons}>{invite.already_in ? <Button size="big" onPress={() => open(invite.id)}>Open workout</Button> : <Button size="big" plate={own} busy={join.isPending} onPress={() => join.mutate()}>Join workout</Button>}<Button look="quiet" onPress={() => router.replace('/today')}>Not now</Button></View>
            </View>
          );
        }}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ wrap: { gap: 22, paddingTop: 12 }, buttons: { gap: 8 } });
