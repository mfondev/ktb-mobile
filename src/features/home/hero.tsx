import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { PlateStack } from '@/components/plate-stack';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/features/data';
import { sessionHref } from '@/features/workouts/running-workout';
import type { Dashboard, SessionSummary } from '@/services/schemas';
import { useColours } from '@/theme';
import { weekOf, weeksInARow } from './week';

const initials = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** What to do next: the running workout, the one that waits, or a new one. */
function useNext(data: Dashboard): { over: string; title: string; about: string; button: string; session: SessionSummary | null } {
  const running = data.open.find((session) => session.status === 'live' && session.my_state === 'joined');
  const waiting = data.open.find((session) => session.status === 'waiting' && session.my_state === 'joined');
  const session = running ?? waiting ?? null;
  if (!session) return { over: '', title: data.finished.length ? 'Ready to lift?' : 'Load the bar', about: '', button: '', session };
  const plan = `${session.exercise_count} ${session.exercise_count === 1 ? 'exercise' : 'exercises'}`;
  return {
    session, title: session.name, about: session.partner ? `${plan} with ${session.partner.name}` : plan,
    over: running ? 'Running now' : 'Up next', button: running ? 'Continue workout' : 'Open workout',
  };
}

/** The top of Today: this week as a bar that gets heavier, and the one thing to do next. */
export function Hero({ data }: { data: Dashboard }) {
  const colours = useColours();
  const { time_zone } = useProfile();
  const week = weekOf(data.today, data.finished, time_zone);
  const done = week.filter((day) => day.trained).length;
  const row = weeksInARow(data.today, data.finished, time_zone);
  const next = useNext(data);
  const count = `${done} ${done === 1 ? 'day' : 'days'} trained this week`;
  return (
    <View style={styles.hero}>
      <View style={[styles.panel, { backgroundColor: colours.iron }]}>
        <PlateStack pairs={done} height={92} label={`${count}.`} onIron />
        <View style={styles.days} accessible={false} importantForAccessibility="no-hide-descendants">
          {week.map(({ day, trained }, index) => (
            <View key={day} style={[styles.day, day === data.today && { borderColor: colours.onIron }, trained && { backgroundColor: colours.onIron }]}>
              <Text look="label" maxFontSizeMultiplier={1.2} style={{ color: trained ? colours.iron : day > data.today ? colours.ironSoft : colours.onIron }}>{initials[index]}</Text>
            </View>
          ))}
        </View>
        <View style={styles.words}>
          <Text look="label" style={{ color: colours.ironSoft }}>{next.over || count}{!next.over && row > 1 ? `. ${row} weeks in a row.` : ''}</Text>
          <Text look="title" style={{ color: colours.onIron }}>{next.title}</Text>
          {next.about ? <Text style={{ color: colours.ironSoft }}>{next.about}</Text> : null}
        </View>
        {next.session
          ? <Button size="big" onPress={() => next.session && router.push(sessionHref(next.session))}>{next.button}</Button>
          : <Button size="big" icon="dumbbell" onPress={() => router.push({ pathname: '/workout/new', params: { mode: 'solo' } })}>Start workout</Button>}
      </View>
      {next.session ? <Button look="secondary" icon="dumbbell" onPress={() => router.push({ pathname: '/workout/new', params: { mode: 'solo' } })}>Start workout</Button> : null}
      <Button look="secondary" size="big" icon="users-round" onPress={() => router.push({ pathname: '/workout/new', params: { mode: 'live' } })}>Train with partner</Button>
    </View>
  );
}
const styles = StyleSheet.create({
  hero: { gap: 12 },
  panel: { borderRadius: 28, paddingVertical: 24, paddingHorizontal: 20, gap: 18, overflow: 'hidden' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  words: { gap: 2 },
});
