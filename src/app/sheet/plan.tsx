import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, IconButton } from '@/components/ui/button';
import { Row, Section, SwitchRow } from '@/components/ui/row';
import { SheetScroll } from '@/components/ui/screen';
import { Empty } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useBests } from '@/features/data';
import { sidesOf } from '@/features/together/pair';
import { exercisesAsk, noteAsk, targetAsk } from '@/features/workouts/asks';
import { draftOf } from '@/features/workouts/drafts';
import { showSet } from '@/features/workouts/shown-set';
import { activeExercises, describeTarget, nextSetOf, resultOf } from '@/features/workouts/target';
import { useSession, useSessionActions } from '@/features/workouts/use-session';
import { takePhoto } from '@/features/camera/take-photo';
import { leave } from '@/lib/leave';
import type { ExerciseDraft, SessionExercise } from '@/services/schemas';
import { uploadPhoto } from '@/services/photos';
import { addExercise, changeExercise, leaveSession, letPartnerAdd, noteSession, passLead, removeExercise } from '@/services/sessions';

/** The whole workout: jump to an exercise, change the plan, hand over the lead, or finish. */
export default function PlanSheet() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { view, me } = useSession(id);
  const bests = useBests();
  const actions = useSessionActions(id);
  const refresh = [keys.session(id)];
  const add = useAct((draft: ExerciseDraft) => addExercise(id, draft), { refresh });
  const change = useAct(({ exercise, answer }: { exercise: SessionExercise; answer: ExerciseDraft | 'remove' }) => (answer === 'remove' ? removeExercise(exercise.id) : changeExercise(exercise.id, answer)), { refresh });
  const allow = useAct((on: boolean) => letPartnerAdd(id, on), { refresh });
  const pass = useAct(() => passLead(id), { refresh, done: 'Your partner is the lead now' });
  const note = useAct((text: string) => noteSession(id, text.trim() || null), { refresh, done: 'Note saved' });
  const photo = useAct((file: Parameters<typeof uploadPhoto>[0]) => uploadPhoto(file, { purpose: 'session', session_id: id }), { refresh, done: 'Photo added' });
  const leaveWorkout = useAct(() => leaveSession(id), { refresh: [keys.dashboard, keys.history, keys.session(id)], onDone: () => router.dismissTo('/today') });
  if (!view) return <SheetScroll title="Workout"><Empty title="This workout is not here">Open it again from Today.</Empty></SheetScroll>;
  const { mine, theirs } = sidesOf(view, me.id);
  const lead = view.lead_id === me.id;
  const canAdd = lead || view.partner_can_add || view.mode === 'solo';
  const joined = theirs?.member.state === 'joined' && !theirs.member.finished_at;
  const exercises = activeExercises(view);
  const go = (exercise: SessionExercise) => {
    showSet(id, { exercise: exercise.id, set: nextSetOf(view, me.id, exercise.id)?.set ?? 1 });
    leave();
  };
  const finish = () => {
    leave();
    actions.finish();
  };
  const left = exercises.some((exercise) => Array.from({ length: exercise.target_sets }, (_, index) => index + 1).some((set) => !resultOf(view, me.id, exercise.id, set)));
  return (
    <SheetScroll title={view.name}>
      <Section>
        {exercises.map((exercise, index) => {
          const done = view.results.filter((result) => result.user_id === me.id && result.session_exercise_id === exercise.id).length;
          const mayChange = lead || (view.partner_can_add && exercise.added_by === me.id);
          return <Row key={exercise.id} title={exercise.name} about={`${describeTarget(exercise, me.weight_unit)}. ${done} of ${exercise.target_sets} done`} onPress={() => go(exercise)} hint="Goes to this exercise" last={index === exercises.length - 1} end={mayChange ? <IconButton icon="pencil" label={`Change ${exercise.name}`} onPress={() => targetAsk.ask(exercise, (answer) => change.mutate({ exercise, answer }))} /> : undefined} />;
        })}
        {canAdd ? <Button look="secondary" icon="plus" busy={add.isPending} onPress={() => exercisesAsk.ask({ chosen: exercises.flatMap((exercise) => exercise.exercise_id ?? []) }, (exercise) => add.mutate(draftOf(exercise, bests.data?.find((best) => best.exercise_id === exercise.id))))}>Add exercises</Button> : <Text shade="soft">Only the lead can add exercises to this workout.</Text>}
      </Section>
      {theirs && lead && joined ? (
        <Section title="You are the lead">
          <SwitchRow title={`${theirs.member.name} can add exercises`} value={view.partner_can_add} onChange={(on) => allow.mutate(on)} disabled={allow.isPending} />
          <Row title={`Make ${theirs.member.name} the lead`} icon="crown" onPress={() => pass.mutate()} last />
        </Section>
      ) : null}
      <Section title="Remember it">
        <Row title={mine?.member.note ? 'Change your note' : 'Add a note'} about={mine?.member.note ?? 'Only you can read it'} icon="sticky-note" onPress={() => noteAsk.ask({ title: 'Note for this workout', about: 'Only you can read it.', value: mine?.member.note ?? '', max: 500 }, (text) => note.mutate(text))} />
        <Row title="Add a photo" about={mine?.member.photo_id ? 'Replaces the one you added' : 'Only you can see it'} icon="camera" onPress={() => takePhoto('workout', (file) => photo.mutate(file))} last />
      </Section>
      <View style={styles.end}>
        <Button size="big" onPress={() => (left ? Alert.alert('Finish now?', 'The sets that are left stay empty.', [{ text: 'Go on', style: 'cancel' }, { text: 'Finish', onPress: finish }]) : finish())}>Finish workout</Button>
        <Button look="danger" busy={leaveWorkout.isPending} onPress={() => Alert.alert('Leave this workout?', theirs && joined ? `${theirs.member.name} can go on. Your finished sets are kept.` : 'Your finished sets are kept.', [{ text: 'Stay', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: () => leaveWorkout.mutate() }])}>Leave workout</Button>
      </View>
    </SheetScroll>
  );
}
const styles = StyleSheet.create({ end: { gap: 8 } });
