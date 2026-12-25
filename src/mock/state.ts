/** What the sample server remembers. It survives a restart of the app, like a real server would. */
import Storage from 'expo-sqlite/kv-store';
import type { EquipmentKind } from '@/lib/shared';
import type { AppNotice, BodyPhoto, ChatMessage, Exercise, ExerciseDraft, Meal, Measurement, Partner, Profile, SessionExercise, SessionMember, SessionView, SetResult, Template, WeightEntry } from '@/services/schemas';
import { seed } from './seed';

export type StoredUser = Omit<Profile, 'name' | 'username'> & { name: string | null; username: string | null };
type Owned<T> = T & { user_id: string };
export type StoredMember = Pick<SessionMember, 'state' | 'joined_at' | 'started_at' | 'finished_at' | 'note' | 'photo_id'> & { user_id: string };
export interface StoredSession extends Omit<SessionView, 'server_now' | 'my_state' | 'members'> {
  created_at: string;
  created_by: string;
  members: StoredMember[];
}
export type StoredMessage = Omit<ChatMessage, 'attachment'> & {
  attachment: null | { kind: 'photo' | 'workout'; photo_id: string | null; card: NonNullable<ChatMessage['attachment']>['card']; reply_session_id: string | null };
};
export interface StoredChat {
  id: string;
  members: { user_id: string; last_read_at: string }[];
  messages: StoredMessage[];
}
export interface StoredPhoto {
  /** `sample:<name>` for a drawing that ships with the app, or the name of a file that this phone keeps. */
  file: string;
  width: number;
  height: number;
  owner: string;
}
export interface State {
  version: number;
  users: StoredUser[];
  partnerships: { a: string; b: string; requested_by: string; status: Partner['status']; since: string | null }[];
  blocks: { blocker: string; blocked: string }[];
  invites: Record<string, string>;
  notices: (Omit<AppNotice, 'session_name' | 'actor'> & { user_id: string; actor_id: string | null })[];
  weights: Owned<WeightEntry>[];
  measurements: Owned<Measurement>[];
  bodyPhotos: Owned<Omit<BodyPhoto, 'width' | 'height'>>[];
  meals: Owned<Meal>[];
  exercises: Exercise[];
  templates: Owned<Template>[];
  sessions: StoredSession[];
  chats: StoredChat[];
  photos: Record<string, StoredPhoto>;
  aiUsed: Record<string, number>;
  codes: Record<string, { sent_at: number; expires_at: number; tries: number; used: boolean }>;
}
export type { EquipmentKind, ExerciseDraft, SessionExercise, SetResult };

const key = 'sample_state';
/** Raise this when the shape or the seed changes. Older sample data is then replaced. */
const version = 1;
let current: State | undefined;

export function state(): State {
  if (current) return current;
  const text = Storage.getItemSync(key);
  const kept = text ? (JSON.parse(text) as State) : null;
  return (current = kept?.version === version ? kept : { ...seed(), version });
}

let saving: ReturnType<typeof setTimeout> | undefined;
/** Keeps the sample data soon after a change, once for a burst of changes. */
export function saveState(): void {
  clearTimeout(saving);
  saving = setTimeout(saveStateNow, 150);
}
export function saveStateNow(): void {
  clearTimeout(saving);
  if (current) Storage.setItemSync(key, JSON.stringify(current));
}
/** Reads the kept data again, as a restart would. */
export const reopenState = (): void => void (current = undefined);
export function resetState(): void {
  current = { ...seed(), version };
  saveStateNow();
}
