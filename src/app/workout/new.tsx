import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, IconButton } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { Avatar } from '@/components/ui/photo';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useBests, usePartners, useProfile, useWorkouts } from '@/features/data';
import { exercisesAsk, targetAsk } from '@/features/workouts/asks';
import { draftOf } from '@/features/workouts/drafts';
import { describeTarget } from '@/features/workouts/target';
import { feel } from '@/lib/haptics';
import { leave } from '@/lib/leave';
import type { ExerciseDraft, Template } from '@/services/schemas';
import { createSession, inviteToSession } from '@/services/sessions';
import { removeWorkout, saveWorkout } from '@/services/workouts';

type Mode = 'solo' | 'live' | 'later' | 'save';
type Item = ExerciseDraft & { key: string };
let count = 0;
const keyed = (draft: ExerciseDraft): Item => ({ ...draft, key: `item-${(count += 1)}` });

/** Waits for the saved workouts, so that the form can start with the right one. */
export default function NewWorkout() {
  const params = useLocalSearchParams<{ mode?: Mode; from?: string }>();
  const workouts = useWorkouts();
  const from = params.from ? workouts.data?.find((workout) => workout.id === params.from) : undefined;
  const mode = params.mode ?? 'solo';
  const title = mode === 'save' ? (params.from ? 'Change workout' : 'New saved workout') : mode === 'solo' ? 'Start workout' : 'Train together';
  if (params.from && !workouts.data) return <Screen><Stack.Screen options={{ title }} /><Loaded query={workouts}>{() => null}</Loaded></Screen>;
  if (params.from && !from) return <Redirect href="/train" />;
  return <><Stack.Screen options={{ title }} /><Builder key={`${mode}-${params.from ?? ''}`} first={mode} from={from} saved={workouts.data ?? []} /></>;
}

function Builder({ first, from, saved }: { first: Mode; from?: Template; saved: Template[] }) {
  const { weight_unit: unit } = useProfile();
  const bests = useBests();
  const partners = usePartners();
  const [mode, setMode] = useState(first);
  const [name, setName] = useState(from?.name ?? '');
  const [items, setItems] = useState<Item[]>(() => [...(from?.template_exercises ?? [])].sort((a, b) => a.position - b.position).map(keyed));
  const [picked, setPicked] = useState(from?.id);
  const [error, setError] = useState<string>();
  const accepted = partners.data?.filter((person) => person.status === 'accepted') ?? [];
  const together = mode === 'live' || mode === 'later';
  // With only one partner there is nothing to choose, so they are chosen already.
  const [choice, setPartner] = useState<string | null>();
  const partner = choice === undefined ? (accepted.length === 1 ? (accepted[0]?.id ?? null) : null) : choice;

  const save = useAct(() => saveWorkout(from?.id ?? null, { name: name.trim() || 'Workout', note: from?.note ?? null, exercises: items }), { refresh: [keys.workouts], done: 'Workout saved', onDone: leave });
  const remove = useAct(() => removeWorkout(from?.id ?? ''), { refresh: [keys.workouts], done: 'Workout deleted', onDone: leave });
  const start = useAct(async () => {
    const { id } = await createSession({ name: name.trim() || 'Workout', mode: mode === 'save' ? 'solo' : mode, exercises: items });
    if (together && partner) await inviteToSession(id, partner);
    return id;
  }, {
    refresh: [keys.dashboard],
    onDone: (id) => {
      feel.heavy();
      router.replace(together ? { pathname: '/together/[id]', params: { id } } : { pathname: '/workout/[id]', params: { id } });
    },
  });
  const use = (workout: Template) => {
    setPicked(workout.id);
    setName(workout.name);
    setError(undefined);
    setItems([...workout.template_exercises].sort((a, b) => a.position - b.position).map(keyed));
  };
  const add = () => exercisesAsk.ask({ chosen: items.flatMap((item) => item.exercise_id ?? []) }, (exercise) => {
    setError(undefined);
    setItems((list) => [...list, keyed(draftOf(exercise, bests.data?.find((best) => best.exercise_id === exercise.id)))]);
  });
  const change = (item: Item) => targetAsk.ask(item, (answer) => setItems((list) => (answer === 'remove' ? list.filter(({ key }) => key !== item.key) : list.map((other) => (other.key === item.key ? { ...answer, key: item.key } : other)))));
  const up = (index: number) => setItems((list) => {
    const next = [...list];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(index - 1, 0, moved);
    return next;
  });
  const submit = () => {
    if (items.length === 0) return setError('Add at least one exercise');
    if (mode === 'save') save.mutate();
    else start.mutate();
  };
  return (
    <Screen footer={<View style={styles.footer}>{error ? <Text look="label" shade="danger" accessibilityLiveRegion="assertive">{error}</Text> : null}<Button size="big" busy={start.isPending || save.isPending} onPress={submit}>{mode === 'save' ? 'Save workout' : together ? (partner ? 'Create and invite' : 'Create workout') : 'Start workout'}</Button></View>}>
      {together ? (
        <Section title="When?">
          <Choices<'live' | 'later'> label="When?" value={mode} onChange={setMode} options={[{ value: 'live', label: 'Live, now', icon: 'radio' }, { value: 'later', label: 'Later, apart', icon: 'calendar-clock' }]} />
          <Text shade="soft">{mode === 'live' ? 'You both lift at the same time and see every set.' : 'You each do it when it suits you, then compare.'}</Text>
        </Section>
      ) : null}
      {together ? (
        <Section title="With">
          {accepted.map((person) => <Row key={person.id} title={person.name} about={`@${person.username}`} start={<Avatar name={person.name} colour={person.plate_colour} photo={person.avatar_id} size={44} />} end={<Text look="label" shade={partner === person.id ? 'ink' : 'soft'}>{partner === person.id ? 'Chosen' : 'Choose'}</Text>} label={`${person.name}${partner === person.id ? ', chosen' : ''}`} onPress={() => setPartner(partner === person.id ? null : person.id)} />)}
          <Text shade="soft">{accepted.length ? 'Or share a link from the next screen.' : 'No partners yet. You can share a link from the next screen.'}</Text>
        </Section>
      ) : null}
      {mode !== 'save' && saved.length ? (
        <Section title="Use a saved workout"><Choices label="Saved workouts" scroll value={picked} onChange={(id) => { const workout = saved.find((item) => item.id === id); if (workout) use(workout); }} options={saved.map((workout) => ({ value: workout.id, label: workout.name }))} /></Section>
      ) : null}
      <Field label="Name" value={name} onChangeText={setName} placeholder="Push day" maxLength={80} autoCapitalize="sentences" />
      <Section title="Exercises">
        {items.map((item, index) => (
          <Row key={item.key} title={item.name} about={describeTarget(item, unit)} hint="Changes sets, reps and weight" onPress={() => change(item)} last={index === items.length - 1} end={index > 0 ? <IconButton icon="arrow-up" label={`Move ${item.name} up`} onPress={() => up(index)} /> : undefined} />
        ))}
        {items.length === 0 ? <Empty art="rack" title="Nothing on the bar yet">Add exercises from the library, or use a saved workout.</Empty> : null}
        <Button look="secondary" icon="plus" onPress={add}>Add exercises</Button>
      </Section>
      {from ? (
        <Section flush>
          {mode === 'solo' ? <Button look="quiet" icon="pencil" onPress={() => router.replace({ pathname: '/workout/new', params: { mode: 'save', from: from.id } })}>Change this saved workout</Button> : null}
          {mode === 'save' ? <Button look="danger" icon="trash-2" busy={remove.isPending} onPress={() => Alert.alert('Delete this workout?', 'Your history stays.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove.mutate() }])}>Delete workout</Button> : null}
        </Section>
      ) : null}
    </Screen>
  );
}
const styles = StyleSheet.create({ footer: { gap: 8 } });
