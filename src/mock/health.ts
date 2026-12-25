import type { HealthKind, HealthReading, HealthSource } from '@/services/health';

const weeks: Record<HealthKind, number[]> = {
  workouts: [1, 0, 1, 0, 1, 1, 0], steps: [8120, 6340, 10480, 7250, 9010, 12330, 5480], active_calories: [420, 310, 560, 340, 480, 610, 260],
  exercise_minutes: [48, 22, 61, 25, 52, 70, 18], weight: [67.1, 67.3, 67.2, 67.4, 67.4, 67.6, 67.7], heart_rate: [132, 0, 138, 0, 129, 141, 0],
};
/** Answers that a real phone could give as well. The developer menu switches between them. */
export type HealthAnswer = 'normal' | 'none' | 'unavailable';
let answer: HealthAnswer = 'normal';
export const setHealthAnswer = (next: HealthAnswer): void => void (answer = next);
export const healthAnswer = (): HealthAnswer => answer;

export const sampleHealth: HealthSource = {
  label: 'Sample data',
  isAvailable: async () => answer !== 'unavailable',
  read: async (kinds) => (answer === 'none' ? [] : kinds.map((kind): HealthReading => ({ kind, week: weeks[kind], value: weeks[kind].findLast((value) => value > 0) ?? 0, at: new Date().toISOString() }))),
};
