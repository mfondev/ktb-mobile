import { z } from 'zod';
import type { ProfileInput } from '@/lib/shared';
import { request } from './client';
import { dashboardSchema, noticeSchema, nothingSchema, type Profile, profileSchema } from './schemas';

export type ProfileChange = Partial<Pick<Profile, 'name' | 'username' | 'weight_unit' | 'length_unit' | 'plate_colour' | 'goal' | 'time_zone' | 'hide_weight' | 'hide_calories' | 'hide_body_photos'>> & { ai_consent?: boolean };

export const getMe = () => request('GET', '/users/me', profileSchema);
/** Finishes a new account. `adult` is always true, because nobody can use KTB without saying so. */
export const createProfile = (profile: ProfileInput & { time_zone: string }) => request('POST', '/users/me', profileSchema, { body: { ...profile, goal: profile.goal || null, adult: true } });
export const updateMe = (change: ProfileChange) => request('PATCH', '/users/me', profileSchema, { body: change });
export const deleteMe = () => request('DELETE', '/users/me', nothingSchema);
export const exportData = () => request('GET', '/users/me/export', z.record(z.string(), z.unknown()));
export const getDashboard = () => request('GET', '/dashboard', dashboardSchema);
export const getNotices = () => request('GET', '/notifications', z.array(noticeSchema));
export const readNotices = (ids: string[]) => request('PATCH', '/notifications/read', nothingSchema, { body: { ids } });
