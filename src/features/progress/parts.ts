import type { Measurement, Pose } from '@/services/schemas';

export const poses: { value: Pose; label: string }[] = [{ value: 'front', label: 'Front' }, { value: 'side', label: 'Side' }, { value: 'back', label: 'Back' }];
export type Part = 'waist_cm' | 'chest_cm' | 'hips_cm' | 'arms_cm' | 'thighs_cm' | 'neck_cm';
export const parts: { key: Part; label: string }[] = [{ key: 'waist_cm', label: 'Waist' }, { key: 'chest_cm', label: 'Chest' }, { key: 'hips_cm', label: 'Hips' }, { key: 'arms_cm', label: 'Arms' }, { key: 'thighs_cm', label: 'Thighs' }, { key: 'neck_cm', label: 'Neck' }];
/** The latest value of one part, however old it is. */
export const latestOf = (entries: Measurement[], part: Part): number | null => [...entries].sort((a, b) => b.measured_at.localeCompare(a.measured_at)).find((entry) => entry[part] !== null)?.[part] ?? null;
