import { describeSet, formatDuration, formatLoad, type WeightUnit } from '@/lib/shared';
import type { SessionExercise, SessionView, SetResult, Target } from '@/services/schemas';

/** One set in words: "10 reps at 60 kg", "45 sec" or "12 reps". */
export function describeOneSet({ target_reps, target_seconds, target_weight_kg }: Omit<Target, 'target_sets'>, unit: WeightUnit): string {
  const amount = target_seconds !== null ? formatDuration(target_seconds) : `${target_reps ?? 0} ${target_reps === 1 ? 'rep' : 'reps'}`;
  return target_weight_kg ? `${amount} at ${formatLoad(target_weight_kg, unit)}` : amount;
}
/** The whole target: "3 sets of 10 at 60 kg". */
export function describeTarget(target: Target, unit: WeightUnit): string {
  const amount = target.target_seconds !== null ? formatDuration(target.target_seconds) : String(target.target_reps ?? 0);
  return `${target.target_sets} ${target.target_sets === 1 ? 'set' : 'sets'} of ${amount}${target.target_weight_kg ? ` at ${formatLoad(target.target_weight_kg, unit)}` : ''}`;
}
/** What was done, with the weight: "7 of 10 at 60 kg". */
export function describeResult(result: Pick<SetResult, 'target_reps' | 'target_seconds' | 'completed_reps' | 'completed_seconds' | 'status' | 'actual_weight_kg'>, unit: WeightUnit): string {
  return result.status === 'skipped' || !result.actual_weight_kg ? describeSet(result) : `${describeSet(result)} at ${formatLoad(result.actual_weight_kg, unit)}`;
}

export const activeExercises = (view: SessionView): SessionExercise[] => view.exercises.filter((exercise) => !exercise.removed_at).sort((a, b) => a.position - b.position);
export const resultOf = (view: SessionView, user: string, exercise: string, set: number): SetResult | undefined => view.results.find((result) => result.user_id === user && result.session_exercise_id === exercise && result.set_number === set);
/** The first set that someone has not done yet, or null when they are through the whole plan. */
export function nextSetOf(view: SessionView, user: string, from?: string): { exercise: SessionExercise; set: number } | null {
  for (const exercise of activeExercises(view)) {
    if (from && exercise.id !== from) continue;
    for (let set = 1; set <= exercise.target_sets; set += 1) if (!resultOf(view, user, exercise.id, set)) return { exercise, set };
  }
  return null;
}
