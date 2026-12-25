import { router } from 'expo-router';
import type { PhotoFile } from '@/services/client';
import type { Pose } from '@/services/schemas';

export type CameraUse = 'avatar' | 'meal' | 'scale' | 'body' | 'workout' | 'chat' | 'code';
let waiting: ((photo: PhotoFile) => void) | null = null;

/** Opens KTB's camera, and gives the photo to whoever asked for it. */
export function takePhoto(use: CameraUse, onPhoto: (photo: PhotoFile) => void, pose?: Pose): void {
  waiting = onPhoto;
  router.push({ pathname: '/camera', params: pose ? { use, pose } : { use } });
}
export function photoTaken(photo: PhotoFile): void {
  waiting?.(photo);
  waiting = null;
}
export const cameraClosed = (): void => void (waiting = null);
