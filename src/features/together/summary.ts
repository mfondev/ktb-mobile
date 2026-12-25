import { activeExercises, resultOf } from '@/features/workouts/target';
import { formatDuration, formatLoad, setFill, type WeightUnit } from '@/lib/shared';
import type { BestsBefore, SessionExercise, SessionView } from '@/services/schemas';

/** How much of the whole plan someone did, from 0 to 1. Extra reps never count as more than full. */
export function share(view: SessionView, user: string): number {
  const fills = activeExercises(view).flatMap((exercise) => Array.from({ length: exercise.target_sets }, (_, index) => setFill(resultOf(view, user, exercise.id, index + 1))));
  return fills.length ? fills.reduce((sum, fill) => sum + fill, 0) / fills.length : 0;
}

/** Bests that this workout beat. Someone's very first time is a start, not a record. */
export function newBests(view: SessionView, me: string, before: BestsBefore[]): { exercise: SessionExercise; text: (unit: WeightUnit) => string }[] {
  return view.exercises.flatMap((exercise) => {
    const old = before.find((item) => item.exercise_id === exercise.exercise_id);
    const sets = view.results.filter((result) => result.user_id === me && result.session_exercise_id === exercise.id && result.status !== 'skipped');
    if (!old || sets.length === 0) return [];
    const weight = Math.max(0, ...sets.filter((set) => (set.completed_reps ?? 0) > 0).map((set) => set.actual_weight_kg ?? 0));
    const reps = Math.max(0, ...sets.map((set) => set.completed_reps ?? 0));
    const seconds = Math.max(0, ...sets.map((set) => set.completed_seconds ?? 0));
    if (old.best_weight_kg !== null && weight > old.best_weight_kg) return [{ exercise, text: (unit: WeightUnit) => `${formatLoad(weight, unit)}, before it was ${formatLoad(old.best_weight_kg ?? 0, unit)}` }];
    if (old.best_seconds !== null && seconds > old.best_seconds) return [{ exercise, text: () => `${formatDuration(seconds)}, before it was ${formatDuration(old.best_seconds ?? 0)}` }];
    if (old.best_weight_kg === null && old.best_reps !== null && reps > old.best_reps) return [{ exercise, text: () => `${reps} reps, before it was ${old.best_reps}` }];
    return [];
  });
}
