import { z } from 'zod';
import { newId } from '@/lib/ids';
import type { Mode, SetInput } from '@/lib/shared';
import { request } from './client';
import { bestsBeforeSchema, type ExerciseDraft, idSchema, lastSetSchema, nothingSchema, sessionInviteSchema, sessionSchema, setResultSchema, type Target } from './schemas';
import { plain } from './workouts';

const at = (id: string, path = '') => `/sessions/${id}${path}`;
const ofExercise = (id: string, path = '') => `/sessions/exercises/${id}${path}`;

export const createSession = (plan: { name: string; mode: Mode; exercises: ExerciseDraft[]; template_id?: string | null }) =>
  request('POST', '/sessions', idSchema, { body: { name: plan.name, mode: plan.mode, exercises: plan.exercises.map(plain), template_id: plan.template_id ?? null } });
export const getSession = (id: string) => request('GET', at(id), sessionSchema);
export const inviteToSession = (id: string, user_id: string) => request('POST', at(id, '/invites'), nothingSchema, { body: { user_id } });
export const cancelInvite = (id: string) => request('DELETE', at(id, '/invites'), nothingSchema);
export const answerInvite = (id: string, accept: boolean) => request('PATCH', at(id, '/invites'), nothingSchema, { body: { accept } });
export const peekSessionInvite = (link: string) => request('GET', `/sessions/invites/${link}`, sessionInviteSchema.nullable());
export const joinByLink = (link: string) => request('POST', `/sessions/invites/${link}/join`, idSchema);
export const startSession = (id: string) => request('POST', at(id, '/start'), nothingSchema);
export const finishSession = (id: string) => request('POST', at(id, '/finish'), nothingSchema);
export const leaveSession = (id: string) => request('POST', at(id, '/leave'), nothingSchema);
export const passLead = (id: string) => request('POST', at(id, '/pass-lead'), nothingSchema);
export const letPartnerAdd = (id: string, partner_can_add: boolean) => request('PATCH', at(id), nothingSchema, { body: { partner_can_add } });
export const startRest = (id: string, seconds: number) => request('POST', at(id, '/rest'), nothingSchema, { body: { seconds } });
export const stopRest = (id: string) => request('DELETE', at(id, '/rest'), nothingSchema);
export const noteSession = (id: string, note: string | null) => request('PATCH', at(id, '/note'), nothingSchema, { body: { note } });
export const addExercise = (id: string, exercise: ExerciseDraft) => request('POST', at(id, '/exercises'), nothingSchema, { body: { ...plain(exercise), id: newId() } });
export const changeExercise = (id: string, target: Target & { note: string | null }) => request('PATCH', ofExercise(id), nothingSchema, { body: { ...target } });
export const removeExercise = (id: string) => request('DELETE', ofExercise(id), nothingSchema);
export const noteExercise = (id: string, note: string | null) => request('PATCH', ofExercise(id, '/note'), nothingSchema, { body: { note } });
export const saveSet = ({ session_exercise_id, set_number, ...set }: SetInput) => request('PUT', ofExercise(session_exercise_id, `/sets/${set_number}`), setResultSchema, { body: set });
export const clearSet = (exercise: string, set: number, recorded_at: string) => request('DELETE', ofExercise(exercise, `/sets/${set}?recorded_at=${encodeURIComponent(recorded_at)}`), nothingSchema);
export const getLastTime = (id: string) => request('GET', at(id, '/last-time'), z.array(lastSetSchema));
export const getBestsBefore = (id: string) => request('GET', at(id, '/bests-before'), z.array(bestsBeforeSchema));
