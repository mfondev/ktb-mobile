import type { AiFood, AiMeal } from '@/lib/shared';

type Known = Omit<AiFood, 'portion' | 'kcal_low' | 'kcal_high'> & { match: RegExp; unit: string };

/** One portion of each food. Rounded from common food tables, and only for trying KTB with sample data. */
const foods: Known[] = [
  { match: /jollof/i, name: 'Jollof rice', unit: 'plate', kcal: 420, protein_g: 9, carbs_g: 68, fat_g: 12 },
  { match: /waakye/i, name: 'Waakye', unit: 'plate', kcal: 480, protein_g: 15, carbs_g: 84, fat_g: 9 },
  { match: /\beba\b|garri/i, name: 'Eba', unit: 'wrap', kcal: 330, protein_g: 2, carbs_g: 78, fat_g: 1 },
  { match: /pounded yam|iyan/i, name: 'Pounded yam', unit: 'wrap', kcal: 340, protein_g: 4, carbs_g: 80, fat_g: 1 },
  { match: /fufu/i, name: 'Fufu', unit: 'wrap', kcal: 330, protein_g: 3, carbs_g: 78, fat_g: 1 },
  { match: /ugali/i, name: 'Ugali', unit: 'serving', kcal: 340, protein_g: 7, carbs_g: 74, fat_g: 2 },
  { match: /injera/i, name: 'Injera', unit: 'piece', kcal: 165, protein_g: 5, carbs_g: 34, fat_g: 1 },
  { match: /misir|lentil/i, name: 'Misir wot', unit: 'cup', kcal: 300, protein_g: 16, carbs_g: 38, fat_g: 10 },
  { match: /egusi/i, name: 'Egusi soup', unit: 'serving', kcal: 380, protein_g: 18, carbs_g: 10, fat_g: 30 },
  { match: /ogbono/i, name: 'Ogbono soup', unit: 'serving', kcal: 340, protein_g: 16, carbs_g: 9, fat_g: 27 },
  { match: /efo|vegetable soup/i, name: 'Efo riro', unit: 'serving', kcal: 260, protein_g: 14, carbs_g: 10, fat_g: 18 },
  { match: /okra|okro/i, name: 'Okra soup', unit: 'serving', kcal: 220, protein_g: 14, carbs_g: 12, fat_g: 13 },
  { match: /pepper soup/i, name: 'Pepper soup', unit: 'bowl', kcal: 240, protein_g: 30, carbs_g: 4, fat_g: 11 },
  { match: /moi ?moi/i, name: 'Moi moi', unit: 'wrap', kcal: 220, protein_g: 13, carbs_g: 24, fat_g: 8 },
  { match: /akara/i, name: 'Akara', unit: 'piece', kcal: 70, protein_g: 2.8, carbs_g: 6, fat_g: 3.8 },
  { match: /\bpap\b|ogi|akamu/i, name: 'Pap', unit: 'cup', kcal: 130, protein_g: 2, carbs_g: 29, fat_g: 0.5 },
  { match: /suya/i, name: 'Suya', unit: 'stick', kcal: 180, protein_g: 21, carbs_g: 4, fat_g: 9 },
  { match: /beans/i, name: 'Beans', unit: 'cup', kcal: 260, protein_g: 15, carbs_g: 40, fat_g: 4 },
  { match: /plantain|dodo/i, name: 'Fried plantain', unit: 'piece', kcal: 60, protein_g: 0.5, carbs_g: 9, fat_g: 2.5 },
  { match: /yam/i, name: 'Boiled yam', unit: 'slice', kcal: 90, protein_g: 1, carbs_g: 21, fat_g: 0.2 },
  { match: /goat/i, name: 'Goat meat', unit: 'piece', kcal: 100, protein_g: 17, carbs_g: 0, fat_g: 3.5 },
  { match: /beef|meat/i, name: 'Beef', unit: 'piece', kcal: 120, protein_g: 15, carbs_g: 0, fat_g: 6.5 },
  { match: /fish|tilapia|mackerel|titus/i, name: 'Fish', unit: 'piece', kcal: 190, protein_g: 24, carbs_g: 0, fat_g: 10 },
  { match: /chicken/i, name: 'Chicken', unit: 'piece', kcal: 210, protein_g: 25, carbs_g: 0, fat_g: 12 },
  { match: /eggs?\b/i, name: 'Egg', unit: 'piece', kcal: 78, protein_g: 6, carbs_g: 0.6, fat_g: 5.5 },
  { match: /bread/i, name: 'Bread', unit: 'slice', kcal: 80, protein_g: 2.7, carbs_g: 15, fat_g: 1 },
  { match: /\brice\b/i, name: 'Rice', unit: 'cup', kcal: 205, protein_g: 4, carbs_g: 45, fat_g: 0.5 },
];
const words: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

function portion(food: Known, count: number): AiFood {
  const times = (value: number) => Math.round(value * count * 10) / 10;
  return {
    name: food.name, portion: `${count} ${food.unit}${count === 1 ? '' : 's'}`,
    kcal: times(food.kcal), kcal_low: times(food.kcal * 0.8), kcal_high: times(food.kcal * 1.25),
    protein_g: times(food.protein_g), carbs_g: times(food.carbs_g), fat_g: times(food.fat_g),
  };
}

/** Stands in for the AI. It knows the foods above, and says so when it recognises none. */
export function sampleEstimate({ text, photo, answer }: { text: string; photo: boolean; answer: string | null }): AiMeal {
  let left = text;
  const found: AiFood[] = [];
  for (const food of foods) {
    const place = left.search(food.match);
    if (place < 0) continue;
    const before = left.slice(0, place).split(/\band\b|\bwith\b|,|\+/i).at(-1) ?? '';
    const number = before.match(/\d+(\.\d+)?/)?.[0] ?? before.toLowerCase().match(/\b(a|one|two|three|four|five|six)\b/)?.[0];
    found.push(portion(food, Math.min(10, number ? (words[number] ?? Number(number)) : 1) || 1));
    left = left.replace(food.match, '');
  }
  if (!found.length && photo && !text) found.push(...foods.filter((food) => ['Jollof rice', 'Chicken'].includes(food.name)).map((food) => portion(food, 1)));
  const chicken = found.find((food) => food.name === 'Chicken');
  if (chicken && answer === 'Yes') Object.assign(chicken, { name: 'Fried chicken', kcal: chicken.kcal + 70, kcal_high: chicken.kcal_high + 110, fat_g: chicken.fat_g + 7.5 });
  return { foods: found, follow_up: chicken && !answer ? { question: 'Was the chicken fried?', options: ['Yes', 'No'] } : null };
}
