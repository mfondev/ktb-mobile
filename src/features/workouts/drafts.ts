import type { Exercise, ExerciseDraft, PersonalBest } from '@/services/schemas';

/** An exercise with a sensible first target. The weight comes from this person's own best, a little lighter. */
export function draftOf(exercise: Exercise, best?: PersonalBest): ExerciseDraft {
  const time = exercise.kind === 'time';
  const weight = best?.best_weight_kg ? Math.round((best.best_weight_kg * 0.9) / 2.5) * 2.5 : null;
  return { exercise_id: exercise.id, name: exercise.name, kind: exercise.kind, muscle_group: exercise.muscle_group, target_sets: 3, target_reps: time ? null : 10, target_seconds: time ? 45 : null, target_weight_kg: weight || null, note: null };
}
