import { z } from 'zod';
import type { MealItem } from '@/lib/shared';
import { type PhotoFile, request } from './client';
import { aiLeftSchema, estimateSchema, ideasSchema, idSchema, type Meal, mealSchema, nothingSchema } from './schemas';

export interface MealInput extends Pick<Meal, 'id' | 'name' | 'slot' | 'eaten_at' | 'is_favourite' | 'estimated_by_ai'> {
  items: MealItem[];
}
export const getMeals = (from: string, days = 1) => request('GET', `/food/meals?from=${from}&days=${days}`, z.array(mealSchema));
export const getMeal = (id: string) => request('GET', `/food/meals/${id}`, mealSchema);
/** Saves a meal and its foods together. The phone makes the ID, so saving twice never makes two meals. */
export const saveMeal = ({ id, items, ...meal }: MealInput) =>
  request('PUT', `/food/meals/${id}`, idSchema, { body: { ...meal, items: items.map(({ name, portion, kcal, kcal_low, kcal_high, protein_g, carbs_g, fat_g }) => ({ name, portion, kcal, kcal_low, kcal_high, protein_g, carbs_g, fat_g })) } });
export const removeMeal = (id: string) => request('DELETE', `/food/meals/${id}`, nothingSchema);
export const getMealIdeas = () => request('GET', '/food/ideas', ideasSchema);
export const getEstimatesLeft = () => request('GET', '/food/ai-left', aiLeftSchema);
export const estimate = (text: string, photo: PhotoFile | null, answer?: { question: string; option: string }) => request('POST', '/food/estimate', estimateSchema, { body: { text, ...answer }, photo });
