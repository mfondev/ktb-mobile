import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, ButtonRow, IconButton } from '@/components/ui/button';
import { Photo } from '@/components/ui/photo';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useMeals, useProfile, useToday, useWeekOfMeals } from '@/features/data';
import { slotLabels } from '@/features/food/slots';
import { Totals } from '@/features/food/totals';
import { showDay } from '@/lib/dates';
import { addDays, dayIn, formatNumber, mealSlots, mealTotals } from '@/lib/shared';
import type { Meal } from '@/services/schemas';
import { useColours } from '@/theme';

/** Calories for each of the last seven days. */
function Week({ today, day, meals, onDay }: { today: string; day: string; meals: Meal[]; onDay: (day: string) => void }) {
  const colours = useColours();
  const { time_zone: zone } = useProfile();
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6)).map((date) => ({ date, kcal: mealTotals(meals.filter((meal) => dayIn(meal.eaten_at, zone) === date).flatMap((meal) => meal.meal_items)).kcal }));
  const most = Math.max(...days.map((item) => item.kcal), 1);
  return (
    <View style={styles.week}>
      {days.map(({ date, kcal }) => (
        <Pressable key={date} style={styles.day} accessibilityRole="button" accessibilityLabel={`${showDay(date)}, ${formatNumber(kcal, 0)} kilocalories`} accessibilityState={{ selected: date === day }} onPress={() => onDay(date)}>
          <Text look="small" shade="soft" maxFontSizeMultiplier={1.1} style={styles.tiny}>{kcal ? formatNumber(kcal, 0) : ''}</Text>
          <View style={[styles.column, { height: 4 + (kcal / most) * 92, backgroundColor: date === day ? colours.food : colours.edge, opacity: kcal ? 1 : 0.4 }]} />
          <Text look="label" shade={date === day ? 'ink' : 'soft'} maxFontSizeMultiplier={1.2}>{showDay(date).slice(0, 2)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Food() {
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const meals = useMeals(day);
  const week = useWeekOfMeals(today);
  const { hide_calories: hidden } = useProfile();
  const { food } = useColours();
  const name = day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : showDay(day);
  const add = (slot?: string) => router.push({ pathname: '/meal/add', params: { ...(slot ? { slot } : {}), ...(day === today ? {} : { day }) } });
  return (
    <Screen onRefresh={() => Promise.all([meals.refetch(), week.refetch()])}>
      <View style={styles.dayRow}>
        <IconButton icon="chevron-left" label="The day before" onPress={() => setPicked(addDays(day, -1))} />
        <Text look="heading" style={styles.dayName} accessibilityLiveRegion="polite">{name}</Text>
        <IconButton icon="chevron-right" label="The day after" disabled={day >= today} onPress={() => setPicked(addDays(day, 1))} />
      </View>
      <Loaded query={meals} skeleton={<Skeleton block={140} />}>
        {(list) => (
          <>
            {list.length ? <Totals large items={list.flatMap((meal) => meal.meal_items)} /> : <Empty art="food" title="No meals on this day">Describe what you ate, take a photo, or do both.</Empty>}
            <ButtonRow>
              <Button icon="utensils" onPress={() => add()}>Add a meal</Button>
              <Button look="secondary" icon="camera" onPress={() => router.push({ pathname: '/meal/add', params: { photo: '1', ...(day === today ? {} : { day }) } })}>Photo</Button>
            </ButtonRow>
            {mealSlots.map((slot) => {
              const inSlot = list.filter((meal) => meal.slot === slot);
              if (!inSlot.length) return null;
              const kcal = mealTotals(inSlot.flatMap((meal) => meal.meal_items)).kcal;
              return (
                <Section key={slot} title={slotLabels[slot]} action={hidden ? undefined : <Text shade="soft">{formatNumber(kcal, 0)} kcal</Text>}>
                  {inSlot.map((meal, index) => (
                    <Row key={meal.id} title={meal.name} about={meal.meal_items.map((item) => item.name).join(', ')} start={meal.photo_id ? <Photo id={meal.photo_id} alt="" style={styles.photo} /> : <View style={[styles.photo, styles.plain, { borderColor: food }]} />} end={hidden ? undefined : <Text look="strong">{formatNumber(mealTotals(meal.meal_items).kcal, 0)}</Text>} onPress={() => router.push({ pathname: '/meal/[id]', params: { id: meal.id } })} last={index === inSlot.length - 1} />
                  ))}
                </Section>
              );
            })}
          </>
        )}
      </Loaded>
      {!hidden && week.data?.length ? <Section title="Last seven days"><Week today={today} day={day} meals={week.data} onDay={setPicked} /></Section> : null}
    </Screen>
  );
}
const styles = StyleSheet.create({
  dayRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -10 },
  dayName: { flex: 1, textAlign: 'center' },
  photo: { width: 48, height: 48, borderRadius: 24 },
  plain: { borderWidth: 5 },
  week: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  column: { alignSelf: 'stretch', borderRadius: 5 },
  tiny: { fontSize: 12, lineHeight: 15 },
});
