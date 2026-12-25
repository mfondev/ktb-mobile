/** The shape of all data. Every answer is checked against these before a screen sees it. */
import { z } from 'zod';
import { aiMealSchema, aiScaleSchema, equipmentKinds, mealItemSchema, mealSlots, modes, muscleGroups, plateColours, setReasons, setStatuses } from '@/lib/shared';

const id = z.string().min(1);
const time = z.string().min(1);
const kind = z.enum(['reps', 'time']);
const muscle = z.enum(muscleGroups);
const amount = z.number().nullable();

export const personSchema = z.object({ id, name: z.string(), username: z.string(), plate_colour: z.enum(plateColours), avatar_id: id.nullable() });
export type Person = z.infer<typeof personSchema>;

export const profileSchema = z.object({
  id, email: z.string(), name: z.string(), username: z.string(), weight_unit: z.enum(['kg', 'lb']), length_unit: z.enum(['cm', 'in']),
  adult_confirmed_at: time.nullable(), goal: z.string().nullable(), plate_colour: z.enum(plateColours), time_zone: z.string(),
  hide_weight: z.boolean(), hide_calories: z.boolean(), hide_body_photos: z.boolean(), ai_consent_at: time.nullable(), avatar_id: id.nullable(), created_at: time,
});
export type Profile = z.infer<typeof profileSchema>;

export const partnerSchema = personSchema.extend({ status: z.enum(['pending', 'accepted']), requested_by_me: z.boolean(), since: time.nullable(), conversation_id: id.nullable() });
export type Partner = z.infer<typeof partnerSchema>;
export const blockedSchema = z.object({ id, name: z.string(), username: z.string() });

export const exerciseSchema = z.object({ id, owner_id: id.nullable(), name: z.string(), muscle_group: muscle, equipment: z.enum(equipmentKinds), kind, instructions: z.string() });
export type Exercise = z.infer<typeof exerciseSchema>;

const target = { target_sets: z.number().int(), target_reps: amount, target_seconds: amount, target_weight_kg: amount };
export interface Target { target_sets: number; target_reps: number | null; target_seconds: number | null; target_weight_kg: number | null }
const draft = { exercise_id: id.nullable(), name: z.string(), kind, muscle_group: muscle, ...target, note: z.string().nullable() };
export const exerciseDraftSchema = z.object(draft);
export type ExerciseDraft = z.infer<typeof exerciseDraftSchema>;

export const templateSchema = z.object({ id, name: z.string(), note: z.string().nullable(), updated_at: time, template_exercises: z.array(z.object({ id, position: z.number(), ...draft })) });
export type Template = z.infer<typeof templateSchema>;

const sessionStatus = z.enum(['waiting', 'live', 'finished']);
const memberState = z.enum(['invited', 'joined', 'left']);
export const setResultSchema = z.object({
  id: id.optional(), client_id: id, user_id: id, session_exercise_id: id, set_number: z.number().int(),
  target_reps: amount, target_seconds: amount, target_weight_kg: amount, completed_reps: amount, completed_seconds: amount, actual_weight_kg: amount,
  status: z.enum(setStatuses), reason: z.enum(setReasons).nullable(), note: z.string().nullable(), recorded_at: time,
});
export type SetResult = z.infer<typeof setResultSchema>;
export const sessionMemberSchema = personSchema.extend({ state: memberState, joined_at: time.nullable(), started_at: time.nullable(), finished_at: time.nullable(), note: z.string().nullable(), photo_id: id.nullable() });
export type SessionMember = z.infer<typeof sessionMemberSchema>;
export const sessionExerciseSchema = z.object({ id, ...draft, position: z.number(), instructions: z.string(), added_by: id.nullable(), removed_at: time.nullable(), created_at: time });
export type SessionExercise = z.infer<typeof sessionExerciseSchema>;
export const sessionSchema = z.object({
  id, name: z.string(), mode: z.enum(modes), status: sessionStatus, lead_id: id.nullable(), partner_can_add: z.boolean(), rest_seconds: z.number(), rest_ends_at: time.nullable(),
  started_at: time.nullable(), finished_at: time.nullable(), source_message_id: id.nullable(), server_now: time, my_state: memberState, invite_token: id.nullable(),
  members: z.array(sessionMemberSchema), exercises: z.array(sessionExerciseSchema), results: z.array(setResultSchema),
  notes: z.array(z.object({ session_exercise_id: id, user_id: id, note: z.string().nullable(), photo_id: id.nullable() })),
});
export type SessionView = z.infer<typeof sessionSchema>;
export const sessionSummarySchema = z.object({
  id, name: z.string(), mode: z.enum(modes), status: sessionStatus, my_state: memberState, created_at: time, started_at: time.nullable(), finished_at: time.nullable(),
  partner: personSchema.nullable(), exercise_count: z.number(), set_count: z.number(), volume_kg: z.number(),
});
export type SessionSummary = z.infer<typeof sessionSummarySchema>;
export const sessionInviteSchema = z.object({ id, name: z.string(), mode: z.enum(['live', 'later']), lead: personSchema.nullable(), exercise_count: z.number(), already_in: z.boolean() });
export type SessionInvite = z.infer<typeof sessionInviteSchema>;
export const lastSetSchema = z.object({ exercise_id: id, set_number: z.number(), reps: amount, seconds: amount, weight_kg: amount });
export type LastSet = z.infer<typeof lastSetSchema>;
export const bestsBeforeSchema = z.object({ exercise_id: id, best_weight_kg: amount, best_reps: amount, best_seconds: amount, best_volume_kg: amount });
export type BestsBefore = z.infer<typeof bestsBeforeSchema>;
export const personalBestSchema = z.object({ exercise_id: id, name: z.string(), kind, muscle_group: muscle, sessions: z.number(), last_at: time, best_weight_kg: amount, best_weight_reps: amount, best_reps: amount, best_seconds: amount });
export type PersonalBest = z.infer<typeof personalBestSchema>;
export const historyPointSchema = z.object({ session_id: id, at: time, best_weight_kg: amount, best_reps: amount, best_seconds: amount, volume_kg: z.number(), sets: z.number() });
export type HistoryPoint = z.infer<typeof historyPointSchema>;

const cardExerciseSchema = z.object({
  exercise_id: id.nullable(), name: z.string(), kind, muscle_group: muscle, ...target,
  results: z.array(setResultSchema.pick({ set_number: true, status: true, target_reps: true, target_seconds: true, completed_reps: true, completed_seconds: true, actual_weight_kg: true })),
});
export type CardExercise = z.infer<typeof cardExerciseSchema>;
export const messageSchema = z.object({
  id, sender_id: id, kind: z.enum(['text', 'photo', 'workout']), body: z.string().nullable(), created_at: time, deleted_at: time.nullable(),
  attachment: z.object({
    kind: z.enum(['photo', 'workout']), photo_id: id.nullable(), width: amount, height: amount,
    card: z.object({ name: z.string(), finished_at: time.nullable(), exercises: z.array(cardExerciseSchema) }).nullable(),
    reply: z.object({ user_id: id, status: sessionStatus, session_id: id.nullable(), exercises: z.array(cardExerciseSchema) }).nullable(),
  }).nullable(),
});
export type ChatMessage = z.infer<typeof messageSchema>;
export const chatSchema = z.object({
  id, last_message_at: time.nullable(), other: personSchema.nullable(), other_last_read_at: time.nullable(), can_send: z.boolean(),
  last: z.object({ kind: z.enum(['text', 'photo', 'workout']), body: z.string().nullable(), sender_id: id, deleted: z.boolean() }).nullable(), unread: z.number(),
});
export type Chat = z.infer<typeof chatSchema>;
export const noticeSchema = z.object({
  id, kind: z.enum(['partner_request', 'partner_accepted', 'session_invite', 'session_joined', 'card_done']), created_at: time, read_at: time.nullable(),
  session_id: id.nullable(), conversation_id: id.nullable(), session_name: z.string().nullable(), actor: personSchema.nullable(),
});
export type AppNotice = z.infer<typeof noticeSchema>;

export const weightSchema = z.object({ id, weight_kg: z.number(), source: z.enum(['typed', 'scale_photo']), note: z.string().nullable(), measured_at: time, created_at: time });
export type WeightEntry = z.infer<typeof weightSchema>;
export const measurementSchema = z.object({ id, waist_cm: amount, chest_cm: amount, hips_cm: amount, arms_cm: amount, thighs_cm: amount, neck_cm: amount, note: z.string().nullable(), measured_at: time, created_at: time });
export type Measurement = z.infer<typeof measurementSchema>;
export const bodyPhotoSchema = z.object({ id, photo_id: id, pose: z.enum(['front', 'side', 'back']), note: z.string().nullable(), taken_at: time, width: z.number(), height: z.number() });
export type BodyPhoto = z.infer<typeof bodyPhotoSchema>;
export type Pose = BodyPhoto['pose'];

export const mealSchema = z.object({
  id, name: z.string(), slot: z.enum(mealSlots), eaten_at: time, is_favourite: z.boolean(), estimated_by_ai: z.boolean(), photo_id: id.nullable(),
  meal_items: z.array(mealItemSchema.extend({ id, position: z.number() })),
});
export type Meal = z.infer<typeof mealSchema>;
export const ideasSchema = z.object({ favourites: z.array(mealSchema), recent: z.array(mealSchema) });
export const aiLeftSchema = z.object({ remaining: z.number(), sample: z.boolean() });
export const estimateSchema = z.object({ meal: aiMealSchema, remaining: z.number().optional() });
export const scanSchema = z.object({ reading: aiScaleSchema, remaining: z.number().optional() });

export const dashboardSchema = z.object({
  today: z.string(), open: z.array(sessionSummarySchema), finished: z.array(sessionSummarySchema), meals: z.array(mealSchema), weights: z.array(weightSchema), people: z.array(partnerSchema), notices: z.array(noticeSchema),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

export const idSchema = z.object({ id });
export const nothingSchema = z.unknown().transform(() => undefined);
