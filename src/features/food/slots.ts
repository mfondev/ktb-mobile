import type { MealSlot } from '@/lib/shared';

export const slotLabels: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks' };
/** The meal that fits the time of day. */
export function slotAt(hour: number): MealSlot {
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 22 && hour >= 18) return 'dinner';
  return 'snack';
}
