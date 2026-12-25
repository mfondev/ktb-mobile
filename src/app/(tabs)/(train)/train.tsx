import { View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { useHistory, useWorkouts } from '@/features/data';
import { HistoryRow } from '@/features/workouts/history-row';

/** Saved workouts first, because that is what someone in a gym is looking for. */
export default function Train() {
  const workouts = useWorkouts();
  const history = useHistory();
  const start = (mode: 'solo' | 'live', from?: string) => router.push({ pathname: '/workout/new', params: from ? { mode, from } : { mode } });
  return (
    <Screen onRefresh={() => void Promise.all([workouts.refetch(), history.refetch()])} refreshing={workouts.isRefetching}>
      <Section flush>
        <Button size="big" icon="dumbbell" onPress={() => start('solo')}>Start workout</Button>
        <View style={{ height: 10 }} />
        <Button size="big" look="secondary" icon="users-round" onPress={() => start('live')}>Train with partner</Button>
      </Section>
      <Section title="Saved workouts">
        <Loaded query={workouts}>
          {(saved) => saved.length ? saved.map((workout) => (
            <Row key={workout.id} title={workout.name} about={workout.template_exercises.map((exercise) => exercise.name).join(', ')} onPress={() => start('solo', workout.id)} hint="Opens this workout, ready to start" />
          )) : <Empty art="rack" title="No saved workouts yet">Save a workout once, and start it again with two taps.</Empty>}
        </Loaded>
        <Button look="secondary" icon="plus" onPress={() => router.push({ pathname: '/workout/new', params: { mode: 'save' } })}>New saved workout</Button>
      </Section>
      <Section title="Look up">
        <Row title="Exercises" about="Search, filter, or add your own" icon="library" onPress={() => router.push('/library')} />
        <Row title="Personal bests" about="Your heaviest and longest sets" icon="trophy" onPress={() => router.push('/bests')} />
        <Row title="History" about="Every finished workout" icon="history" onPress={() => router.push('/history')} last />
      </Section>
      {history.data?.length ? (
        <Section title="Last workouts">
          {history.data.slice(0, 3).map((session, index, all) => <HistoryRow key={session.id} session={session} last={index === all.length - 1} />)}
        </Section>
      ) : null}
    </Screen>
  );
}
