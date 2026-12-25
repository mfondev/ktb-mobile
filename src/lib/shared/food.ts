import { z } from "zod";
import { formatNumber } from "./units";

export const mealSlots = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealSlot = (typeof mealSlots)[number];

const grams = z.number().min(0).max(2000);

/** One food as the AI must return it. Negative and impossible values fail here. */
export const aiFoodSchema = z.object({
  name: z.string().trim().min(1).max(120),
  portion: z.string().trim().max(80),
  kcal: z.number().min(0).max(5000),
  kcal_low: z.number().min(0).max(5000),
  kcal_high: z.number().min(0).max(8000),
  protein_g: grams,
  carbs_g: grams,
  fat_g: grams,
});
export type AiFood = z.infer<typeof aiFoodSchema>;

export const aiMealSchema = z.object({
  foods: z.array(aiFoodSchema).max(30),
  follow_up: z
    .object({
      question: z.string().trim().min(1).max(120),
      options: z.array(z.string().trim().min(1).max(40)).min(2).max(4),
    })
    .nullable(),
});
export type AiMeal = z.infer<typeof aiMealSchema>;

export const aiScaleSchema = z.object({
  found: z.boolean(),
  value: z.number().min(0).max(1500).nullable(),
  unit: z.enum(["kg", "lb"]).nullable(),
});
export type AiScale = z.infer<typeof aiScaleSchema>;

export const mealItemSchema = z.object({
  name: z.string().trim().min(1, "Give this food a name").max(120),
  portion: z.string().trim().max(80),
  kcal: z.number().min(0).max(10000),
  kcal_low: z.number().min(0),
  kcal_high: z.number().max(20000),
  protein_g: grams,
  carbs_g: grams,
  fat_g: grams,
});
export type MealItem = z.infer<typeof mealItemSchema>;

export interface MealTotals {
  kcal: number;
  kcal_low: number;
  kcal_high: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

/** Add up the foods. Totals always come from here, never from the AI. */
export function mealTotals(items: MealTotals[]): MealTotals {
  const total: MealTotals = { kcal: 0, kcal_low: 0, kcal_high: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  for (const item of items) for (const key of Object.keys(total) as (keyof MealTotals)[]) total[key] += Number(item[key]);
  return total;
}

/** Calories expected from the nutrients: 4 per gram of protein and carbohydrate, 9 per gram of fat. */
export function kcalFromNutrients(item: Pick<MealTotals, "protein_g" | "carbs_g" | "fat_g">): number {
  return item.protein_g * 4 + item.carbs_g * 4 + item.fat_g * 9;
}

/**
 * Whether calories and nutrients roughly agree. Small foods pass, because rounding matters more there.
 * Alcohol and fibre explain some difference, so the tolerance is wide.
 */
export function nutrientsMatch(item: Pick<MealTotals, "kcal" | "protein_g" | "carbs_g" | "fat_g">): boolean {
  const difference = Math.abs(item.kcal - kcalFromNutrients(item));
  return difference <= 60 || difference <= item.kcal * 0.3;
}

/** Put the low and high ends in order around the estimate and widen a range that claims to be exact. */
export function cleanAiFood(food: AiFood): MealItem {
  const low = Math.min(food.kcal_low, food.kcal * 0.9);
  const high = Math.max(food.kcal_high, food.kcal * 1.1);
  return { ...food, kcal_low: Math.floor(low), kcal_high: Math.ceil(high) };
}

/** Change a food's calories and move its range in proportion. */
export function withKcal(item: MealItem, kcal: number): MealItem {
  if (item.kcal === 0) return { ...item, kcal, kcal_low: kcal, kcal_high: kcal };
  const scale = kcal / item.kcal;
  return { ...item, kcal, kcal_low: Math.min(kcal, item.kcal_low * scale), kcal_high: Math.max(kcal, item.kcal_high * scale) };
}

const nearest10 = (value: number) => Math.round(value / 10) * 10;
const shown = (value: number) => formatNumber(nearest10(value), 0);

/** An honest estimate, such as "About 650 kcal, likely 520 to 800". */
export function describeEstimate(total: Pick<MealTotals, "kcal" | "kcal_low" | "kcal_high">): string {
  const about = `About ${shown(total.kcal)} kcal`;
  const low = nearest10(total.kcal_low);
  const high = nearest10(total.kcal_high);
  return high - low < 20 ? about : `${about}, likely ${shown(low)} to ${shown(high)}`;
}
