import { createAsk } from '@/lib/ask';
import type { MealItem } from '@/lib/shared';

/** Opens one food to change it. A null question starts an empty one. */
export const foodAsk = createAsk<MealItem | null, MealItem | 'remove'>('/sheet/food');
