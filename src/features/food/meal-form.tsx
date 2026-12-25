import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { Row, Section, SwitchRow } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/features/data';
import { formatNumber, type MealItem, type MealSlot, mealSlots } from '@/lib/shared';
import { foodAsk } from './asks';
import { slotLabels } from './slots';
import { Totals } from './totals';

export interface MealDraft {
  name: string;
  slot: MealSlot;
  items: MealItem[];
  favourite: boolean;
}
/** A meal with all its foods, before it is saved or when it is changed. */
export function MealForm({ first, top, actions, saving, onSave }: { first: MealDraft; top?: ReactNode; actions?: ReactNode; saving: boolean; onSave: (meal: MealDraft) => void }) {
  const { hide_calories: hidden } = useProfile();
  const [meal, setMeal] = useState(first);
  const [error, setError] = useState<string>();
  const change = (part: Partial<MealDraft>) => { setError(undefined); setMeal((before) => ({ ...before, ...part })); };
  const add = () => foodAsk.ask(null, (answer) => { if (answer !== 'remove') setMeal((before) => ({ ...before, items: [...before.items, answer] })); });
  const edit = (at: number, item: MealItem) => foodAsk.ask(item, (answer) => setMeal((before) => ({ ...before, items: answer === 'remove' ? before.items.filter((_, index) => index !== at) : before.items.map((other, index) => (index === at ? answer : other)) })));
  const save = () => {
    if (!meal.items.length) return setError('Add at least one food');
    onSave({ ...meal, name: meal.name.trim() || meal.items.slice(0, 2).map((item) => item.name).join(' and ').slice(0, 120) });
  };
  return (
    <Screen footer={<View style={styles.footer}>{error ? <Text look="label" shade="danger" accessibilityLiveRegion="assertive">{error}</Text> : null}<Button size="big" busy={saving} onPress={save}>Save meal</Button></View>}>
      {top}
      <Totals large items={meal.items} />
      <Section title="Foods">
        {meal.items.map((item, index) => {
          const about = [item.portion, hidden ? '' : `${formatNumber(item.kcal, 0)} kcal${item.kcal_high > item.kcal_low ? `, likely ${formatNumber(item.kcal_low, 0)} to ${formatNumber(item.kcal_high, 0)}` : ''}`, `protein ${formatNumber(item.protein_g, 0)} g, carbs ${formatNumber(item.carbs_g, 0)} g, fat ${formatNumber(item.fat_g, 0)} g`].filter(Boolean).join('\n');
          return <Row key={`${item.name}-${index}`} title={item.name} about={about} hint="Changes this food" onPress={() => edit(index, item)} last={index === meal.items.length - 1} />;
        })}
        <ButtonRow><Button look="secondary" icon="plus" onPress={add}>Add food</Button></ButtonRow>
      </Section>
      <Field label="Name of the meal" value={meal.name} onChangeText={(name) => change({ name })} placeholder="Jollof rice and chicken" maxLength={120} />
      <Section title="Which meal?"><Choices label="Which meal?" value={meal.slot} onChange={(slot) => change({ slot })} options={mealSlots.map((value) => ({ value, label: slotLabels[value] }))} /></Section>
      <SwitchRow title="Favourite" about="Keeps it at the top when you add a meal" value={meal.favourite} onChange={(favourite) => change({ favourite })} last />
      {actions}
    </Screen>
  );
}
const styles = StyleSheet.create({ footer: { gap: 8 } });
