import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Notice } from '@/components/ui/notice';
import { SheetScroll } from '@/components/ui/screen';
import { foodAsk } from '@/features/food/asks';
import { leave } from '@/lib/leave';
import { formatNumber, kcalFromNutrients, type MealItem, mealItemSchema, nutrientsMatch, withKcal } from '@/lib/shared';

const blank: MealItem = { name: '', portion: '', kcal: 0, kcal_low: 0, kcal_high: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
const numberOf = (text: string): number => Number(text.replace(',', '.')) || 0;

/** One food, by hand. */
export default function FoodSheet() {
  const asked = foodAsk.useAsked();
  const first = asked?.question ?? blank;
  const show = (value: number) => (asked?.question ? formatNumber(value, 1).replace(/,/g, '') : '');
  const [name, setName] = useState(first.name);
  const [portion, setPortion] = useState(first.portion);
  const [kcal, setKcal] = useState(show(first.kcal));
  const [protein, setProtein] = useState(show(first.protein_g));
  const [carbs, setCarbs] = useState(show(first.carbs_g));
  const [fat, setFat] = useState(show(first.fat_g));
  const [error, setError] = useState<string>();
  if (!asked) return <Redirect href="/food" />;
  const grams = { protein_g: numberOf(protein), carbs_g: numberOf(carbs), fat_g: numberOf(fat) };
  const summed = Math.round(kcalFromNutrients(grams));
  const typed = numberOf(kcal);
  const answer = (given: MealItem | 'remove') => {
    leave();
    asked.answer(given);
  };
  const save = () => {
    // Someone who only knows the calories, or only the grams, can leave the rest out.
    const amount = kcal.trim() ? typed : summed;
    const base = { ...first, name: name.trim(), portion: portion.trim(), ...grams };
    const checked = mealItemSchema.safeParse(amount === first.kcal ? base : withKcal(base, amount));
    if (checked.success) answer(checked.data);
    else setError(checked.error.issues[0]?.path[0] === 'name' ? 'Give this food a name' : 'One of the numbers is too high. Check them, then save again.');
  };
  return (
    <SheetScroll title={asked.question ? 'Change food' : 'Add food'} footer={<Button size="big" onPress={save}>Save food</Button>}>
      {error && error !== 'Give this food a name' ? <Notice tone="error">{error}</Notice> : null}
      <Field label="Food" value={name} onChangeText={(text) => { setName(text); setError(undefined); }} error={error === 'Give this food a name' ? error : undefined} placeholder="Jollof rice" maxLength={120} autoFocus={!asked.question} />
      <Field label="Portion" value={portion} onChangeText={setPortion} placeholder="2 cups, about 350 g" maxLength={80} />
      <Field label="Calories" unit="kcal" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" placeholder={summed ? String(summed) : '0'} large />
      <View style={styles.row}>
        <View style={styles.cell}><Field label="Protein" unit="g" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="0" /></View>
        <View style={styles.cell}><Field label="Carbs" unit="g" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="0" /></View>
        <View style={styles.cell}><Field label="Fat" unit="g" value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="0" /></View>
      </View>
      {typed && summed && !nutrientsMatch({ kcal: typed, ...grams }) ? <Notice>{`Protein, carbs and fat add up to about ${summed} kcal. You can save it as it is.`}</Notice> : null}
      {asked.question ? <Button look="danger" icon="trash-2" onPress={() => answer('remove')}>Remove food</Button> : null}
    </SheetScroll>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 10 }, cell: { flex: 1 } });
