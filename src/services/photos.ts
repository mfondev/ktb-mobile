import type { ImageSource } from 'expo-image';
import { z } from 'zod';
import { type PhotoFile, request } from './client';
import { fileSource } from '@/mock/files';
import { state } from '@/mock/state';
import type { Pose } from './schemas';

/** What a photo is for decides where it goes and who may see it. */
export type PhotoPlace =
  | { purpose: 'avatar' }
  | { purpose: 'body'; pose: Pose; note?: string | null }
  | { purpose: 'meal'; meal_id: string }
  | { purpose: 'session'; session_id: string }
  | { purpose: 'exercise'; session_exercise_id: string }
  | { purpose: 'chat'; conversation_id: string; message_id: string; text: string };

export const uploadPhoto = (photo: PhotoFile, place: PhotoPlace) => request('POST', '/photos', z.object({ id: z.string(), width: z.number(), height: z.number() }), { body: place, photo });

/** Where `expo-image` finds a photo. */
export function photoSource(id: string | null): ImageSource | number | undefined {
  const photo = id ? state().photos[id] : undefined;
  return photo ? (fileSource(photo.file) as ImageSource | number | undefined) : undefined;
}
/** A copy of a photo to send on, such as a body photo that goes into a chat. */
export function photoFile(id: string, width: number, height: number): PhotoFile {
  const file = state().photos[id]?.file ?? '';
  return { uri: file.startsWith('sample:') ? file : ((photoSource(id) as ImageSource | undefined)?.uri ?? ''), width, height };
}

/** What to show for a photo that is not saved yet. */
export const previewOf = (photo: PhotoFile): ImageSource | number => (photo.uri.startsWith('sample:') ? (fileSource(photo.uri) as number | undefined) : undefined) ?? { uri: photo.uri };
