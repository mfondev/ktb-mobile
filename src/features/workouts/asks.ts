import { createAsk } from '@/lib/ask';
import type { ExerciseKind, PlateColour, SetReason } from '@/lib/shared';
import type { Exercise, ExerciseDraft } from '@/services/schemas';

export interface DialQuestion {
  exercise: string;
  set: number;
  kind: ExerciseKind;
  target: number;
  value: number;
  colour: PlateColour;
  reason: SetReason | null;
  note: string | null;
}
export type DialAnswer = { done: number; reason: SetReason | null; note: string | null; stop: boolean } | 'skip';
export const dialAsk = createAsk<DialQuestion, DialAnswer>('/sheet/dial');
export const exercisesAsk = createAsk<{ chosen: string[] }, Exercise>('/sheet/exercises');
export const targetAsk = createAsk<ExerciseDraft, ExerciseDraft | 'remove'>('/sheet/target');
export const noteAsk = createAsk<{ title: string; about?: string; value: string; max: number }, string>('/sheet/note');
export const restAsk = createAsk<{ seconds: number }, number>('/sheet/rest');
