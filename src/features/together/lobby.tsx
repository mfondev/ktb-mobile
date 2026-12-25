import { router } from 'expo-router';
import { Alert, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, ReduceMotion } from 'react-native-reanimated';
import { SplitBar } from '@/components/split-bar';
import { Button, ButtonRow } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Avatar } from '@/components/ui/photo';
import { Row, Section } from '@/components/ui/row';
import { Text } from '@/components/ui/text';
import { keys, useAct, usePartners, useProfile } from '@/features/data';
import { activeExercises, describeTarget } from '@/features/workouts/target';
import { workoutLink } from '@/features/invite/links';
import { feel } from '@/lib/haptics';
import { leave } from '@/lib/leave';
import type { SessionView } from '@/services/schemas';
import { cancelInvite, inviteToSession, leaveSession, startSession } from '@/services/sessions';
import { useColours } from '@/theme';
import { Frame } from './frame';
import type { PartnerState, Side } from './pair';

interface LobbyProps {
  view: SessionView;
  mine: Side;
  theirs: Side | null;
  partner: PartnerState;
  online: boolean;
}
/** Where two people wait for each other. The partner's plate slides onto the empty end of the bar when they join. */
export function Lobby({ view, mine, theirs, partner, online }: LobbyProps) {
  const colours = useColours();
  const me = useProfile();
  const partners = usePartners();
  const refresh = [keys.session(view.id), keys.dashboard];
  const invite = useAct((id: string) => inviteToSession(view.id, id), { refresh });
  const cancel = useAct(() => cancelInvite(view.id), { refresh });
  const start = useAct(() => startSession(view.id), { refresh, onDone: () => feel.heavy() });
  const leaveWorkout = useAct(() => leaveSession(view.id), { refresh, onDone: leave });
  const lead = view.lead_id === me.id;
  const joined = partner === 'here' || partner === 'away' || partner === 'finished';
  const later = view.mode === 'later';
  const name = theirs?.member.name ?? '';
  const title = joined ? `${name} is here` : partner === 'invited' ? `Waiting for ${name}` : later ? 'Train at different times' : 'Who is lifting with you?';
  const about = joined
    ? later ? 'You each do it when it suits you. The results come together.' : lead ? 'Start when you are both ready.' : 'The lead starts the workout.'
    : partner === 'invited' ? 'They get the invitation in KTB. You can start without them, and they can still join.' : 'Invite a partner, or share the link with someone new.';
  const accepted = partners.data?.filter((person) => person.status === 'accepted') ?? [];
  const share = () => view.invite_token && void Share.share({ message: `Lift with me on KTB: ${view.name}. ${workoutLink(view.invite_token)}` });
  const confirmLeave = () => Alert.alert('Leave this workout?', lead && joined ? `${name} becomes the lead and can go on.` : 'The workout is closed.', [{ text: 'Stay', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: () => leaveWorkout.mutate() }]);
  const actions = (
    <>
      {lead || later ? <Button size="done" plate={mine.colour} busy={start.isPending} onPress={() => start.mutate()}>{joined || later ? 'Start' : 'Start without them'}</Button> : <Notice>{`${name || 'Your partner'} is the lead. The workout opens here when it starts.`}</Notice>}
      <Button look="quiet" busy={leaveWorkout.isPending} onPress={confirmLeave}>Leave workout</Button>
    </>
  );
  return (
    <Frame footer={actions}>
      <View style={styles.top}>
        <Text look="label" shade="soft">{later ? 'Later' : 'Live'}, {view.exercises.filter((exercise) => !exercise.removed_at).length} exercises</Text>
        <Text look="hero">{title}</Text>
        <Text shade="soft">{about}</Text>
      </View>
      <View style={styles.bar}>
        <View style={styles.people}>
          <View style={styles.person}><Avatar name={mine.member.name} colour={mine.colour} photo={mine.member.avatar_id} size={64} /><Text look="strong">You</Text></View>
          {theirs ? (
            <Animated.View key={theirs.member.id + String(joined)} entering={FadeInUp.duration(260).reduceMotion(ReduceMotion.System)} style={styles.person}>
              <View style={[styles.person, !joined && styles.pending]}>
                <Avatar name={name} colour={theirs.colour} photo={theirs.member.avatar_id} size={64} />
                <Text look="strong">{name}</Text>
              </View>
            </Animated.View>
          ) : <View style={styles.person}><View style={[styles.empty, { borderColor: colours.edge }]} /><Text shade="soft">Partner</Text></View>}
        </View>
        <SplitBar height={56} left={{ colour: mine.colour, fill: 0.5 }} right={{ colour: theirs?.colour ?? (mine.colour === 'red' ? 'blue' : 'red'), fill: joined ? 0.5 : 0 }} label={joined ? `You and ${name} are ready.` : 'Your side of the bar is ready. The other side is empty.'} />
      </View>
      {!online ? <Notice tone="offline">You are offline. You can start alone, and your sets are saved on this phone.</Notice> : null}
      {joined || !lead ? null : partner === 'invited' ? <Button look="quiet" busy={cancel.isPending} onPress={() => cancel.mutate()}>Take back the invitation</Button> : (
        <Section title="Invite">
          {accepted.map((person) => <Row key={person.id} title={person.name} about={`@${person.username}`} start={<Avatar name={person.name} colour={person.plate_colour} photo={person.avatar_id} size={44} />} end={<Button look="secondary" busy={invite.isPending && invite.variables === person.id} onPress={() => invite.mutate(person.id)} accessibilityLabel={`Invite ${person.name}`}>Invite</Button>} />)}
          {accepted.length === 0 ? <Text shade="soft">You have no partners yet. Share the link, and they join you here.</Text> : null}
          <ButtonRow>
            <Button look="secondary" icon="share-2" onPress={share}>Share link</Button>
            <Button look="secondary" icon="qr-code" onPress={() => router.push({ pathname: '/invite', params: { workout: view.invite_token ?? '' } })}>Show code</Button>
          </ButtonRow>
        </Section>
      )}
      <Section title={view.name}>
        {activeExercises(view).map((exercise, index, all) => <Row key={exercise.id} title={exercise.name} about={describeTarget(exercise, me.weight_unit)} last={index === all.length - 1} />)}
      </Section>
    </Frame>
  );
}

const styles = StyleSheet.create({
  top: { gap: 8 },
  bar: { gap: 18 },
  people: { flexDirection: 'row', justifyContent: 'space-around' },
  person: { alignItems: 'center', gap: 6 },
  pending: { opacity: 0.55 },
  empty: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderStyle: 'dashed' },
});
