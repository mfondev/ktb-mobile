import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { LineChart } from '@/components/line-chart';
import { Button, ButtonRow } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useExerciseHistory, useExercises, useProfile } from '@/features/data';
import { showShortDate } from '@/lib/dates';
import { leave } from '@/lib/leave';
import { equipmentLabels, formatDuration, formatLoad, formatWeight, muscleLabels } from '@/lib/shared';
import type { HistoryPoint } from '@/services/schemas';
import { deleteExercise } from '@/services/workouts';

type Measure = 'weight' | 'reps' | 'time' | 'volume';
const read: Record<Measure, (point: HistoryPoint) => number | null> = { weight: (point) => point.best_weight_kg, reps: (point) => point.best_reps, time: (point) => point.best_seconds, volume: (point) => point.volume_kg || null };
const names: Record<Measure, string> = { weight: 'Heaviest set', reps: 'Most reps', time: 'Longest set', volume: 'Total weight' };

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { weight_unit: unit, time_zone: zone } = useProfile();
  const exercises = useExercises();
  const history = useExerciseHistory(id);
  const [chosen, setChosen] = useState<Measure>();
  const remove = useAct(() => deleteExercise(id), { refresh: [keys.exercises], done: 'Exercise deleted', onDone: leave });
  const show: Record<Measure, (value: number) => string> = { weight: (value) => formatLoad(value, unit), reps: (value) => `${Math.round(value)} reps`, time: (value) => formatDuration(Math.round(value)), volume: (value) => formatWeight(value, unit, 0) };
  return (
    <Screen>
      <Loaded query={exercises}>
        {(all) => {
          const exercise = all.find((item) => item.id === id);
          if (!exercise) return <Empty art="rack" title="This exercise is gone">It was deleted. Your finished sets are still in your history.</Empty>;
          return (
            <>
              <Stack.Screen options={{ title: exercise.name }} />
              <View style={styles.words}>
                <Text look="title">{exercise.name}</Text>
                <Text shade="soft">{muscleLabels[exercise.muscle_group]}, {equipmentLabels[exercise.equipment].toLowerCase()}</Text>
                {exercise.instructions ? <Text style={styles.how}>{exercise.instructions}</Text> : null}
              </View>
              <Section title="Your progress">
                <Loaded query={history}>
                  {(points) => {
                    const measures = (['weight', 'reps', 'time', 'volume'] as const).filter((measure) => points.some((point) => read[measure](point)));
                    const measure = chosen && measures.includes(chosen) ? chosen : measures[0];
                    if (!measure) return <Empty title="No sets yet">Your first set of this exercise starts the chart.</Empty>;
                    const line = points.flatMap((point) => { const value = read[measure](point); return value ? [{ at: Date.parse(point.at), value }] : []; }).sort((a, b) => a.at - b.at);
                    const best = Math.max(...line.map((point) => point.value));
                    return (
                      <View style={styles.chart}>
                        {measures.length > 1 ? <Choices label="What to show" scroll value={measure} onChange={setChosen} options={measures.map((value) => ({ value, label: names[value] }))} /> : null}
                        {/* The chart shows the latest value in large type already, so the best is only added when it is another one. */}
                        {line.length > 1 && line.at(-1)?.value === best ? null : <View><Text look="giant">{show[measure](best)}</Text><Text shade="soft">Your best so far</Text></View>}
                        {line.length > 1 ? <LineChart points={line} title={`${exercise.name}, ${names[measure].toLowerCase()}`} format={show[measure]} formatDate={(at) => showShortDate(at, zone)} /> : null}
                        {points.slice(0, 5).map((point, index, list) => <Row key={point.session_id} title={showShortDate(point.at, zone)} about={`${point.sets} sets`} end={<Text look="strong">{show[measure](read[measure](point) ?? 0)}</Text>} onPress={() => router.push({ pathname: '/together/summary/[id]', params: { id: point.session_id } })} last={index === list.length - 1} />)}
                      </View>
                    );
                  }}
                </Loaded>
              </Section>
              {exercise.owner_id ? (
                <ButtonRow>
                  <Button look="secondary" icon="pencil" onPress={() => router.push({ pathname: '/sheet/new-exercise', params: { id } })}>Change</Button>
                  <Button look="danger" icon="trash-2" busy={remove.isPending} onPress={() => Alert.alert('Delete this exercise?', 'Your finished sets stay in your history.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove.mutate() }])}>Delete</Button>
                </ButtonRow>
              ) : null}
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ words: { gap: 6 }, how: { marginTop: 8 }, chart: { gap: 18 } });
