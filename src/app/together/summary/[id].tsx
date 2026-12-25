import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SplitBar } from '@/components/split-bar';
import { Button, ButtonRow } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Photo } from '@/components/ui/photo';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { sidesOf } from '@/features/together/pair';
import { newBests, share } from '@/features/together/summary';
import { describeResult, resultOf } from '@/features/workouts/target';
import { useLive, useSession } from '@/features/workouts/use-session';
import { showDate } from '@/lib/dates';
import { formatNumber, formatWeight, fromKg, setFill, totalVolumeKg } from '@/lib/shared';
import type { SessionView } from '@/services/schemas';
import { getBestsBefore } from '@/services/sessions';
import { useColours } from '@/theme';

export default function SummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession(id);
  const { view } = session;
  return (
    <>
      <Stack.Screen options={{ title: view?.name ?? '' }} />
      {view ? <Summary view={view} unsent={session.unsent} me={session.me.id} /> : <Screen><Loaded query={session} skeleton={<Skeleton block={220} />}>{() => null}</Loaded></Screen>}
    </>
  );
}

/** What two people did together. It adds up, and it never ranks them. */
function Summary({ view, unsent, me }: { view: SessionView; unsent: number; me: string }) {
  const colours = useColours();
  const { online } = useLive(view.id, me);
  const { weight_unit: unit, time_zone: zone } = useSession(view.id).me;
  const bests = useQuery({ queryKey: ['bests-before', view.id], queryFn: () => getBestsBefore(view.id), staleTime: Infinity });
  const { mine, theirs } = sidesOf(view, me);
  if (!mine) return null;
  const other = theirs && theirs.member.state !== 'invited' ? theirs : null;
  const resultsOf = (user: string) => view.results.filter((result) => result.user_id === user);
  const my = resultsOf(me);
  const their = other ? resultsOf(other.member.id) : [];
  const [myVolume, theirVolume] = [totalVolumeKg(my), totalVolumeKg(their)];
  const total = myVolume + theirVolume;
  const running = other && other.member.state === 'joined' && !other.member.finished_at;
  const best = newBests(view, me, bests.data ?? []);
  const exercises = view.exercises.filter((exercise) => view.results.some((result) => result.session_exercise_id === exercise.id)).sort((a, b) => a.position - b.position);
  const name = other?.member.name ?? '';
  return (
    <Screen footer={
      <ButtonRow>
        <Button look="secondary" size="big" onPress={() => (router.canDismiss() ? router.dismissTo('/today') : router.replace('/today'))}>Done</Button>
        <Button size="big" icon="send-horizontal" onPress={() => router.push({ pathname: '/sheet/send-workout', params: { id: view.id } })}>Send to chat</Button>
      </ButtonRow>
    }>
      <View style={styles.top}>
        <Text look="label" shade="soft">{showDate(mine.member.finished_at ?? view.server_now, zone)}</Text>
        <Text look="hero">{other ? 'Done, together.' : 'Done. Well lifted.'}</Text>
      </View>
      {unsent > 0 || !online ? <Notice tone="offline" quiet>{unsent > 0 ? 'Saved on this phone. It goes out when you are back online.' : 'You are offline. This is the copy on your phone.'}</Notice> : null}
      {running ? <Notice quiet>{view.mode === 'later' ? `${name} has not finished yet. Their sets appear here.` : `${name} is still lifting. Their sets appear here as they go.`}</Notice> : null}

      <View style={styles.block}>
        <SplitBar height={76} locked left={{ colour: mine.colour, fill: share(view, me) }} right={other ? { colour: other.colour, fill: share(view, other.member.id) } : null} label={`You did ${my.filter((result) => result.status !== 'skipped').length} sets.${other ? ` ${name} did ${their.filter((result) => result.status !== 'skipped').length}.` : ''}`} />
        {total > 0 ? <View><Text look="giant">{formatNumber(fromKg(total, unit), 1)} {unit}</Text><Text shade="soft">{other ? 'moved between you' : 'moved in total'}</Text></View> : null}
        <View style={styles.columns}>
          {([[mine, my, myVolume, 'You'], ...(other ? [[other, their, theirVolume, name] as const] : [])] as const).map(([side, results, volume, title]) => (
            <View key={side.member.id} style={[styles.column, { borderTopColor: colours.plate[side.colour] }]}>
              <Text look="strong" numberOfLines={1}>{title}</Text>
              <Text shade="soft">{results.filter((result) => result.status !== 'skipped').length} sets</Text>
              {volume > 0 ? <Text shade="soft">{formatWeight(volume, unit, 1)}</Text> : null}
            </View>
          ))}
        </View>
      </View>

      {best.length ? <Section title="New personal bests">{best.map(({ exercise, text }, index) => <Row key={exercise.id} title={exercise.name} about={text(unit)} icon="trophy" last={index === best.length - 1} />)}</Section> : null}

      {exercises.map((exercise) => {
        const sets = Math.max(exercise.target_sets, ...view.results.filter((result) => result.session_exercise_id === exercise.id).map((result) => result.set_number));
        const notes = view.notes.filter((note) => note.session_exercise_id === exercise.id);
        return (
          <Section key={exercise.id} title={exercise.name}>
            {Array.from({ length: sets }, (_, index) => index + 1).map((set) => {
              const own = resultOf(view, me, exercise.id, set);
              const others = other ? resultOf(view, other.member.id, exercise.id, set) : undefined;
              if (!own && !others) return null;
              return (
                <View key={set} style={styles.set}>
                  <SplitBar height={12} left={{ colour: mine.colour, fill: setFill(own) }} right={other ? { colour: other.colour, fill: setFill(others) } : null} label={`Set ${set}`} />
                  <View style={styles.results}>
                    <Text look="small" style={styles.result}>{own ? describeResult(own, unit) : 'Not done'}</Text>
                    {other ? <Text look="small" style={[styles.result, styles.end]}>{others ? describeResult(others, unit) : 'Not done'}</Text> : null}
                  </View>
                </View>
              );
            })}
            {notes.map((note) => (
              <View key={note.user_id} style={styles.note}>
                {note.note ? <Text><Text look="label">{note.user_id === me ? 'You' : name}: </Text>{note.note}</Text> : null}
                {note.photo_id ? <Photo id={note.photo_id} alt={`Photo of ${exercise.name}`} style={styles.photo} /> : null}
              </View>
            ))}
          </Section>
        );
      })}
      {exercises.length === 0 ? <Text shade="soft">No sets were saved in this workout.</Text> : null}
      {mine.member.note || mine.member.photo_id ? <Section title="Your note">{mine.member.note ? <Text>{mine.member.note}</Text> : null}{mine.member.photo_id ? <Photo id={mine.member.photo_id} alt="Your workout photo" style={styles.photo} /> : null}</Section> : null}
    </Screen>
  );
}
const styles = StyleSheet.create({
  top: { gap: 4 },
  block: { gap: 18 },
  columns: { flexDirection: 'row', gap: 16 },
  column: { flex: 1, borderTopWidth: 5, paddingTop: 10, gap: 2 },
  set: { gap: 5, paddingVertical: 4 },
  results: { flexDirection: 'row', gap: 12 },
  result: { flex: 1 },
  end: { textAlign: 'right' },
  note: { gap: 8, marginTop: 6 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16 },
});
