import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { SheetScroll } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { keys, useAct, useExercises } from '@/features/data';
import { explain } from '@/lib/errors';
import { leave } from '@/lib/leave';
import { equipmentKinds, equipmentLabels, type ExerciseKind, muscleGroups, muscleLabels } from '@/lib/shared';
import { createExercise, type NewExercise, updateExercise } from '@/services/workouts';

export default function NewExerciseSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const known = useExercises().data?.find((exercise) => exercise.id === id);
  const [exercise, setExercise] = useState<NewExercise>(() => ({ name: known?.name ?? '', muscle_group: known?.muscle_group ?? 'chest', equipment: known?.equipment ?? 'barbell', kind: known?.kind ?? 'reps', instructions: known?.instructions ?? '' }));
  const [error, setError] = useState<string>();
  const change = (part: Partial<NewExercise>) => { setError(undefined); setExercise((before) => ({ ...before, ...part })); };
  const save = useAct((input: NewExercise) => (id ? updateExercise(id, input) : createExercise(input)), { refresh: [keys.exercises], done: id ? 'Exercise changed' : 'Exercise added', quiet: true, onDone: leave });
  const submit = () => {
    const name = exercise.name.trim();
    if (!name) return setError('Give it a name');
    save.mutate({ ...exercise, name, instructions: exercise.instructions.trim() });
  };
  return (
    <SheetScroll title={id ? 'Change exercise' : 'Your own exercise'} footer={<Button size="big" busy={save.isPending} onPress={submit}>Save exercise</Button>}>
      <Field label="Name" value={exercise.name} onChangeText={(name) => change({ name })} error={error ?? (save.error ? explain(save.error) : undefined)} maxLength={60} autoFocus={!id} />
      <Text look="label">Muscle group</Text>
      <Choices label="Muscle group" value={exercise.muscle_group} onChange={(muscle_group) => change({ muscle_group })} options={muscleGroups.map((value) => ({ value, label: muscleLabels[value] }))} />
      <Text look="label">Equipment</Text>
      <Choices label="Equipment" value={exercise.equipment} onChange={(equipment) => change({ equipment })} options={equipmentKinds.map((value) => ({ value, label: equipmentLabels[value] }))} />
      <Text look="label">What do you count?</Text>
      <Choices<ExerciseKind> label="What do you count?" value={exercise.kind} onChange={(kind) => change({ kind })} options={[{ value: 'reps', label: 'Reps' }, { value: 'time', label: 'Time' }]} />
      <Field label="How to do it" hint="Optional" value={exercise.instructions} onChangeText={(instructions) => change({ instructions })} multiline maxLength={500} />
    </SheetScroll>
  );
}
