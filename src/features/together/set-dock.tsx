import { useState } from 'react';
import { Button, ButtonRow } from '@/components/ui/button';
import { Stepper } from '@/components/ui/stepper';
import { useProfile } from '@/features/data';
import { type DialAnswer, dialAsk } from '@/features/workouts/asks';
import type { SetPlace } from '@/features/workouts/shown-set';
import { resultOf } from '@/features/workouts/target';
import type { useSessionActions } from '@/features/workouts/use-session';
import { feel } from '@/lib/haptics';
import { loadValue, toKg, weightStep } from '@/lib/shared';
import type { LastSet, SessionExercise, SessionView } from '@/services/schemas';
import type { PartnerState, Side } from './pair';
import { RestBar } from './rest-bar';

interface SetDockProps {
  view: SessionView;
  mine: Side;
  theirs: Side | null;
  partner: PartnerState;
  exercise: SessionExercise | null;
  set: number;
  waits: boolean;
  lastTime: LastSet[];
  actions: ReturnType<typeof useSessionActions>;
  onDone: (place: SetPlace) => void;
  onNext: () => void;
}

/** Everything a tired thumb needs, at the bottom of the screen: the weight, "Done", and the rest. */
export function SetDock({ view, mine, theirs, partner, exercise, set, waits, lastTime, actions, onDone, onNext }: SetDockProps) {
  const { weight_unit: unit, id: me } = useProfile();
  /** Weights that were changed by hand, for each exercise. They stay for the next sets. */
  const [weights, setWeights] = useState<Record<string, number>>({});
  const shared = Boolean(theirs) && partner !== 'left';
  const rest = <RestBar endsAt={view.rest_ends_at} seconds={view.rest_seconds} shared={shared && view.mode === 'live'} onRest={actions.rest} />;
  if (!exercise) return <>{rest}<Button size="done" plate={mine.colour} onPress={actions.finish}>Finish workout</Button></>;

  const own = view.results.filter((result) => result.user_id === me && result.session_exercise_id === exercise.id);
  const result = resultOf(view, me, exercise.id, set);
  const latest = [...own].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at)).findLast((item) => item.actual_weight_kg !== null);
  const before = lastTime.filter((item) => item.exercise_id === exercise.exercise_id);
  const known = result?.actual_weight_kg ?? latest?.actual_weight_kg ?? exercise.target_weight_kg ?? (before.find((item) => item.set_number === set) ?? before.at(-1))?.weight_kg ?? 0;
  const kg = weights[exercise.id] ?? known;
  const time = exercise.kind === 'time';
  const target = exercise.target_reps ?? exercise.target_seconds ?? 10;

  const save = (done: number | null, extra: Partial<Pick<Exclude<DialAnswer, 'skip'>, 'reason' | 'note'>> = {}, at = set) =>
    actions.save(exercise, { set_number: at, completed_reps: time ? null : done, completed_seconds: time ? done : null, actual_weight_kg: done === null || time || !kg ? null : kg, skipped: done === null, ...extra });
  const place = { exercise: exercise.id, set };
  const done = () => {
    feel.lock();
    save(target);
    onDone(place);
  };
  const dial = () => dialAsk.ask({
    exercise: exercise.name, set, kind: exercise.kind, target, value: (time ? result?.completed_seconds : result?.completed_reps) ?? target, colour: mine.colour, reason: result?.reason ?? null, note: result?.note ?? null,
  }, (answer) => {
    feel.lock();
    if (answer === 'skip') save(null);
    else {
      save(answer.done, { reason: answer.reason, note: answer.note });
      // Someone in pain does not have to skip every other set of this exercise by hand.
      if (answer.stop) for (let other = 1; other <= exercise.target_sets; other += 1) if (other !== set && !resultOf(view, me, exercise.id, other)) save(null, { reason: 'pain' }, other);
    }
    onDone(place);
  });

  if (result) return (
    <>
      {rest}
      <ButtonRow>
        <Button look="secondary" onPress={dial}>Change</Button>
        <Button look="secondary" icon="rotate-ccw" onPress={() => { actions.clear(exercise.id, set); onNext(); }}>Undo</Button>
      </ButtonRow>
      <Button size="big" plate={waits ? undefined : mine.colour} look={waits ? 'secondary' : 'primary'} onPress={onNext}>{waits ? 'Go on without waiting' : 'Next set'}</Button>
    </>
  );
  return (
    <>
      {rest}
      {time ? null : <Stepper large hideLabel label="Weight" unit={unit} step={weightStep(unit)} value={loadValue(kg, unit)} max={unit === 'kg' ? 1000 : 2200} onChange={(value) => setWeights((all) => ({ ...all, [exercise.id]: toKg(value, unit) }))} />}
      <Button testID="done" size="done" plate={mine.colour} onPress={done} accessibilityHint={`Saves ${target} ${time ? 'seconds' : 'reps'}`}>Done</Button>
      <Button look="quiet" onPress={dial}>Did less or more</Button>
    </>
  );
}
