import { z } from 'zod';
import { request } from './client';
import { type Exercise, type ExerciseDraft, exerciseSchema, historyPointSchema, nothingSchema, personalBestSchema, sessionSummarySchema, templateSchema } from './schemas';

export type NewExercise = Pick<Exercise, 'name' | 'muscle_group' | 'equipment' | 'kind' | 'instructions'>;
export interface WorkoutPlan {
  name: string;
  note: string | null;
  exercises: ExerciseDraft[];
}
export const getExercises = () => request('GET', '/exercises', z.array(exerciseSchema));
export const createExercise = (exercise: NewExercise) => request('POST', '/exercises', exerciseSchema, { body: exercise });
export const updateExercise = (id: string, exercise: NewExercise) => request('PATCH', `/exercises/${id}`, exerciseSchema, { body: exercise });
export const deleteExercise = (id: string) => request('DELETE', `/exercises/${id}`, nothingSchema);

export const getWorkouts = () => request('GET', '/workouts', z.array(templateSchema));
export const saveWorkout = (id: string | null, plan: WorkoutPlan) => request(id ? 'PATCH' : 'POST', id ? `/workouts/${id}` : '/workouts', templateSchema, { body: { ...plan, exercises: plan.exercises.map(plain) } });
export const removeWorkout = (id: string) => request('DELETE', `/workouts/${id}`, nothingSchema);
export const getHistory = (finished: boolean, limit = 100) => request('GET', `/workouts/history?finished=${finished}&limit=${limit}`, z.array(sessionSummarySchema));
export const getBests = () => request('GET', '/workouts/bests', z.array(personalBestSchema));
export const getExerciseHistory = (id: string) => request('GET', `/workouts/exercises/${id}/history`, z.array(historyPointSchema));

/** Only the fields that belong to a plan. */
export const plain = ({ exercise_id, name, kind, muscle_group, target_sets, target_reps, target_seconds, target_weight_kg, note }: ExerciseDraft): ExerciseDraft => ({ exercise_id, name, kind, muscle_group, target_sets, target_reps, target_seconds, target_weight_kg, note });
