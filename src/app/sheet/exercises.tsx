import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { exercisesAsk } from '@/features/workouts/asks';
import { ExerciseList } from '@/features/workouts/exercise-list';
import { feel } from '@/lib/haptics';
import { leave } from '@/lib/leave';
import { useColours } from '@/theme';

/** Picks exercises for a workout. It stays open, so that several can be added in one go. */
export default function ExercisesSheet() {
  const asked = exercisesAsk.useAsked();
  const insets = useSafeAreaInsets();
  const colours = useColours();
  const [chosen, setChosen] = useState(asked?.question.chosen ?? []);
  if (!asked) return <Redirect href="/library" />;
  const added = chosen.length - asked.question.chosen.length;
  return (
    <View style={[styles.fill, { backgroundColor: colours.surface }]}>
      <View style={styles.title}><Text look="title">Add exercises</Text></View>
      <ExerciseList chosen={chosen} onPress={(exercise) => { feel.tick(); asked.answer(exercise); setChosen((list) => [...list, exercise.id]); }} below={<Button look="secondary" icon="plus" onPress={() => router.push('/sheet/new-exercise')}>Add your own exercise</Button>} bottom={24} />
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16), borderTopColor: colours.line }]}><Button size="big" onPress={leave}>{added > 0 ? `Done, ${added} added` : 'Close'}</Button></View>
    </View>
  );
}
const styles = StyleSheet.create({ fill: { flex: 1 }, title: { paddingHorizontal: 20, paddingTop: 28 }, footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth } });
