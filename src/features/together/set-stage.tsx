import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { SplitBar } from '@/components/split-bar';
import { Button, ButtonRow, IconButton } from '@/components/ui/button';
import { Chip } from '@/components/ui/chips';
import { Icon, type IconName } from '@/components/ui/icon';
import { Photo } from '@/components/ui/photo';
import { Text } from '@/components/ui/text';
import { keys, useAct, useProfile } from '@/features/data';
import { takePhoto } from '@/features/camera/take-photo';
import { noteAsk } from '@/features/workouts/asks';
import { useRest } from '@/features/workouts/rest';
import { describeOneSet, resultOf } from '@/features/workouts/target';
import type { Cheer } from '@/features/workouts/use-session';
import { feel } from '@/lib/haptics';
import { describeSet, formatDuration, formatLoad, setFill } from '@/lib/shared';
import type { LastSet, SessionExercise, SessionView, SetResult } from '@/services/schemas';
import { uploadPhoto } from '@/services/photos';
import { noteExercise } from '@/services/sessions';
import { useColours } from '@/theme';
import type { PartnerState, Side } from './pair';

/** What is going on around the workout, such as a lost connection. */
export interface StageState {
  icon: IconName;
  text: string;
}
/** One quiet line. It takes the place of another line, so that the bar never moves. */
export function StateLine({ icon, text }: StageState) {
  return <View style={styles.state} accessibilityLiveRegion="polite"><Icon name={icon} size={20} /><Text look="label" style={styles.stateText}>{text}</Text></View>;
}

interface SetStageProps {
  state: StageState | null;
  view: SessionView;
  mine: Side;
  theirs: Side | null;
  partner: PartnerState;
  exercise: SessionExercise;
  set: number;
  waits: boolean;
  cheer: Cheer | null;
  /** Missing while the phone is offline, because a cheer only makes sense at that moment. */
  onCheer?: (text: string) => void;
  lastTime: LastSet[];
  onSet: (set: number) => void;
}
const cheers = ['Strong!', 'One more!', 'Nice form!', 'Breathe'];
const doing: Record<PartnerState, string> = { none: '', invited: 'Not here yet', here: 'Lifting', away: 'Reconnecting', left: 'Left', finished: 'Finished' };

/** Below this height the stage gets tighter, so that the bar still shows above the buttons. */
const shortPhone = 700;

/** One side's number, above its half of the bar. */
function Count({ result, exercise, name, status, end }: { result: SetResult | undefined; exercise: SessionExercise; name: string; status: string; end: 'left' | 'right' }) {
  const { weight_unit: unit } = useProfile();
  const short = useWindowDimensions().height < shortPhone;
  const target = exercise.target_reps ?? exercise.target_seconds;
  const time = exercise.kind === 'time';
  const done = result ? (time ? result.completed_seconds : result.completed_reps) : null;
  const under = !result ? status : result.status === 'skipped' ? 'Skipped' : `of ${time ? formatDuration(target ?? 0) : (result.target_reps ?? target ?? 0)}${result.actual_weight_kg ? `, ${formatLoad(result.actual_weight_kg, unit)}` : ''}`;
  return (
    <View style={[styles.count, end === 'right' && styles.right]}>
      <Text look="label" numberOfLines={1} maxFontSizeMultiplier={1.4}>{name}</Text>
      <Text look={short ? 'figure' : 'giant'} shade={done === null ? 'edge' : 'ink'}>{done === null ? '–' : time ? formatDuration(done) : done}</Text>
      <Text look="small" shade="soft" numberOfLines={1} maxFontSizeMultiplier={1.4}>{under}</Text>
    </View>
  );
}

/** The set that is on now: the exercise, the target, and the bar that both people fill. */
export function SetStage({ state, view, mine, theirs, partner, exercise, set, waits, cheer, onCheer, lastTime, onSet }: SetStageProps) {
  const colours = useColours();
  const { weight_unit: unit, id: me } = useProfile();
  const short = useWindowDimensions().height < shortPhone;
  const [cheering, setCheering] = useState(false);
  const resting = useRest(view.rest_ends_at) > 0;
  const refresh = [keys.session(view.id)];
  const saveNote = useAct((note: string) => noteExercise(exercise.id, note.trim() || null), { refresh });
  const savePhoto = useAct((photo: Parameters<typeof uploadPhoto>[0]) => uploadPhoto(photo, { purpose: 'exercise', session_exercise_id: exercise.id }), { refresh, done: 'Photo added' });
  const my = resultOf(view, me, exercise.id, set);
  const their = theirs ? resultOf(view, theirs.member.id, exercise.id, set) : undefined;
  const name = theirs?.member.name ?? '';
  const before = lastTime.filter((item) => item.exercise_id === exercise.exercise_id);
  const last = before.find((item) => item.set_number === set) ?? before.at(-1);
  const notes = view.notes.filter((note) => note.session_exercise_id === exercise.id);
  const myNote = notes.find((note) => note.user_id === me);
  const label = `Set ${set}. You: ${my ? describeSet(my) : 'not done yet'}.${theirs ? ` ${name}: ${their ? describeSet(their) : 'not done yet'}.` : ''}`;
  return (
    <View style={[styles.stage, short && styles.tight]}>
      <View style={styles.head}>
        <Text look="hero" numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.75}>{exercise.name}</Text>
        <Text look="heading">Set {set} of {exercise.target_sets}, {describeOneSet(exercise, unit)}</Text>
        {state ? <StateLine {...state} /> : last && !short ? <Text shade="soft">Last time: {last.seconds ? formatDuration(last.seconds) : `${last.reps ?? 0} reps`}{last.weight_kg ? ` at ${formatLoad(last.weight_kg, unit)}` : ''}</Text> : null}
      </View>

      <View style={styles.barBlock}>
        <View style={styles.counts}>
          <Count result={my} exercise={exercise} name={theirs ? 'You' : 'This set'} status={resting ? 'Next' : 'Your turn'} end="left" />
          {theirs ? (
            <View style={styles.middle}>
              {my && their ? <Text look="strong" accessibilityLiveRegion="polite" style={styles.locked}>Locked in</Text>
                : partner === 'here' && view.mode === 'live' && onCheer ? <><IconButton icon="heart" label={`Cheer ${name}`} size={48} fill={colours.sunken} colour={colours.ink} filled={cheering} onPress={() => setCheering((open) => !open)} /><Text look="small" shade="soft" maxFontSizeMultiplier={1.3} accessible={false}>Cheer</Text></> : null}
            </View>
          ) : null}
          {theirs ? <Count result={their} exercise={exercise} name={name} status={resting && partner === 'here' && view.mode === 'live' ? 'Resting' : doing[partner]} end="right" /> : null}
        </View>
        <SplitBar height={short ? 56 : 76} left={{ colour: mine.colour, fill: setFill(my) }} right={theirs ? { colour: theirs.colour, fill: setFill(their) } : null} locked={Boolean(my && (!theirs || their))} label={label} />
        {cheer && theirs ? (
          <View pointerEvents="none" style={styles.cheerPlace}><Animated.View key={cheer.id} entering={ZoomIn.springify().damping(14).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(180)} style={[styles.cheer, { backgroundColor: colours.plate[theirs.colour], borderColor: colours.chalk }]} accessibilityLiveRegion="assertive">
            <Text look="heading" style={{ color: colours.onPlate[theirs.colour] }}>{cheer.text}</Text>
          </Animated.View></View>
        ) : null}
      </View>

      {cheering && onCheer ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cheers}>
          {cheers.map((text) => <Chip key={text} label={text} onPress={() => { feel.light(); onCheer(text); setCheering(false); }} />)}
        </ScrollView>
      ) : <View style={styles.sets} accessibilityRole="tablist">
        {Array.from({ length: exercise.target_sets }, (_, index) => index + 1).map((number) => {
          const own = resultOf(view, me, exercise.id, number);
          const other = theirs ? resultOf(view, theirs.member.id, exercise.id, number) : undefined;
          const on = number === set;
          return (
            <Pressable key={number} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`Set ${number}, ${own ? describeSet(own) : 'not done'}`} onPress={() => onSet(number)} style={[styles.set, { borderColor: on ? colours.ink : 'transparent' }]}>
              <Text look="label" shade={on ? 'ink' : 'soft'} maxFontSizeMultiplier={1.3}>{number}</Text>
              <View style={styles.mini}><SplitBar height={10} left={{ colour: mine.colour, fill: setFill(own) }} right={theirs ? { colour: theirs.colour, fill: setFill(other) } : null} label="" /></View>
            </Pressable>
          );
        })}
      </View>}

      {notes.map((note) => (note.note || note.photo_id ? (
        <View key={note.user_id} style={styles.note}>
          <Text look="label">{note.user_id === me ? 'Your note' : `${name}'s note`}</Text>
          {note.note ? <Text>{note.note}</Text> : null}
          {note.photo_id ? <Photo id={note.photo_id} alt={`Photo of ${exercise.name}`} style={styles.photo} /> : null}
        </View>
      ) : null))}
      {exercise.note ? <View style={styles.note}><Text look="label">Plan</Text><Text>{exercise.note}</Text></View> : null}
      <ButtonRow even>
        <Button look="quiet" icon="sticky-note" busy={saveNote.isPending} onPress={() => noteAsk.ask({ title: `Note for ${exercise.name}`, about: theirs ? `${name} can read it.` : undefined, value: myNote?.note ?? '', max: 300 }, (note) => saveNote.mutate(note))}>{myNote?.note ? 'Change note' : 'Add note'}</Button>
        <Button look="quiet" icon="camera" busy={savePhoto.isPending} onPress={() => takePhoto('workout', (photo) => savePhoto.mutate(photo))}>Add photo</Button>
      </ButtonRow>
      {exercise.exercise_id ? <Button look="quiet" icon="info" onPress={() => exercise.exercise_id && router.push({ pathname: '/exercise/[id]', params: { id: exercise.exercise_id } })}>How to do it</Button> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  stage: { gap: 20 },
  tight: { gap: 10 },
  head: { gap: 6 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  stateText: { flexShrink: 1 },
  barBlock: { gap: 10 },
  counts: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  count: { flex: 1 },
  right: { alignItems: 'flex-end' },
  middle: { alignItems: 'center', justifyContent: 'center', minWidth: 72 },
  locked: { textAlign: 'center' },
  cheerPlace: { position: 'absolute', left: 0, right: 0, top: 22, alignItems: 'center' },
  bleed: { marginHorizontal: -20 },
  cheers: { gap: 8, paddingHorizontal: 20, minHeight: 52, alignItems: 'center' },
  cheer: { borderRadius: 18, borderWidth: 3, paddingHorizontal: 16, paddingVertical: 8 },
  sets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  set: { minWidth: 62, flexGrow: 1, minHeight: 52, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8 },
  mini: { alignSelf: 'stretch' },
  note: { gap: 4 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, marginTop: 6 },
});
