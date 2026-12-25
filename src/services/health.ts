/**
 * Where health data comes from. The app only knows this interface, so a real source can replace
 * the sample one later without any change to a screen. Apple Health needs a special build outside Expo Go.
 */
export type HealthKind = 'workouts' | 'steps' | 'active_calories' | 'exercise_minutes' | 'weight' | 'heart_rate';
export interface HealthReading {
  kind: HealthKind;
  /** The value of today, or the latest one. In kg for weight. */
  value: number;
  /** The last seven days, the oldest first. */
  week: number[];
  at: string;
}
export interface HealthSource {
  /** Shown next to the data, so that nobody takes it for their own. */
  label: string;
  isAvailable: () => Promise<boolean>;
  read: (kinds: HealthKind[]) => Promise<HealthReading[]>;
}
