import { z } from "zod";
import { formatDuration } from "./units";

export const setStatuses = ["full", "partial", "extra", "skipped"] as const;
export type SetStatus = (typeof setStatuses)[number];

export const setReasons = ["too_heavy", "tired", "pain", "no_time", "other"] as const;
export type SetReason = (typeof setReasons)[number];
export const setReasonLabels: Record<SetReason, string> = {
  too_heavy: "Too heavy",
  tired: "Tired",
  pain: "Pain",
  no_time: "No time",
  other: "Other",
};

export type ExerciseKind = "reps" | "time";

/** A set as the app saves it. `client_id` is made on the phone and stays the same on every retry. */
export const setInputSchema = z.object({
  client_id: z.uuid(),
  session_exercise_id: z.uuid(),
  set_number: z.number().int().min(1).max(100),
  target_reps: z.number().int().min(1).max(1000).nullable(),
  target_seconds: z.number().int().min(1).max(86400).nullable(),
  target_weight_kg: z.number().min(0).max(1000).nullable(),
  completed_reps: z.number().int().min(0).max(1000).nullable(),
  completed_seconds: z.number().int().min(0).max(86400).nullable(),
  actual_weight_kg: z.number().min(0).max(1000).nullable(),
  skipped: z.boolean(),
  reason: z.enum(setReasons).nullable(),
  note: z.string().max(300).nullable(),
  recorded_at: z.iso.datetime(),
});
export type SetInput = z.infer<typeof setInputSchema>;

/** The parts of a result that decide how it is shown. */
export interface SetOutcome {
  target_reps: number | null;
  target_seconds: number | null;
  completed_reps: number | null;
  completed_seconds: number | null;
  status: SetStatus;
}

/** Judge a set against its own target. The database applies the same rule when it saves. */
export function setStatus(completed: number | null, target: number | null, skipped = false): SetStatus {
  if (skipped || completed === null) return "skipped";
  if (target === null || completed === target) return "full";
  return completed < target ? "partial" : "extra";
}

/** Text for a result, such as "7 of 10", "10", "12 of 10", "40 of 60 sec" or "Skipped". */
export function describeSet(result: SetOutcome): string {
  if (result.status === "skipped") return "Skipped";
  if (result.completed_seconds !== null) {
    if (result.target_seconds === null || result.status === "full") return formatDuration(result.completed_seconds);
    return result.target_seconds < 60 && result.completed_seconds < 60
      ? `${result.completed_seconds} of ${result.target_seconds} sec`
      : `${formatDuration(result.completed_seconds)} of ${formatDuration(result.target_seconds)}`;
  }
  const done = result.completed_reps ?? 0;
  if (result.target_reps === null || result.status === "full") return String(done);
  return `${done} of ${result.target_reps}`;
}

/** How full a person's side of the split bar is, from 0 to 1. */
export function setFill(result: SetOutcome | undefined): number {
  if (!result || result.status === "skipped") return 0;
  const done = result.completed_reps ?? result.completed_seconds ?? 0;
  const target = result.target_reps ?? result.target_seconds;
  if (!target) return done > 0 ? 1 : 0;
  return Math.min(1, done / target);
}

export interface VolumeSet {
  completed_reps: number | null;
  actual_weight_kg: number | null;
}

/** Total weight lifted: reps times weight, added up over every set. */
export function totalVolumeKg(sets: VolumeSet[]): number {
  return sets.reduce((sum, set) => sum + (set.completed_reps ?? 0) * (set.actual_weight_kg ?? 0), 0);
}

/** Alone, both at once, or a partner who does the same workout afterwards. */
export const modes = ["solo", "live", "later"] as const;
export type Mode = (typeof modes)[number];
