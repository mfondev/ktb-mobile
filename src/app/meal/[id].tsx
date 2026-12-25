import { Stack, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet } from 'react-native';
import { Button } from '@/components/ui/button';
import { Photo } from '@/components/ui/photo';
import { Screen } from '@/components/ui/screen';
import { Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useMeal, useProfile } from '@/features/data';
import { type MealDraft, MealForm } from '@/features/food/meal-form';
import { showDateTime } from '@/lib/dates';
import { leave } from '@/lib/leave';
import { removeMeal, saveMeal } from '@/services/food';

export default function MealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useMeal(id);
  const { time_zone: zone } = useProfile();
  const refresh = [keys.meals, keys.ideas, keys.dashboard];
  const save = useAct((meal: MealDraft) => {
    if (!query.data) throw new Error('A meal must be loaded before it is saved');
    return saveMeal({ id, name: meal.name, slot: meal.slot, eaten_at: query.data.eaten_at, is_favourite: meal.favourite, estimated_by_ai: query.data.estimated_by_ai, items: meal.items });
  }, { refresh, done: 'Meal saved', onDone: leave });
  const remove = useAct(() => removeMeal(id), { refresh, done: 'Meal deleted', onDone: leave });
  const meal = query.data;
  if (!meal) return <Screen><Loaded query={query} skeleton={<Skeleton block={160} />}>{() => null}</Loaded></Screen>;
  return (
    <>
      <Stack.Screen options={{ title: meal.name }} />
      <MealForm
        first={{ name: meal.name, slot: meal.slot, items: meal.meal_items, favourite: meal.is_favourite }} saving={save.isPending} onSave={(draft) => save.mutate(draft)}
        top={<>{meal.photo_id ? <Photo id={meal.photo_id} alt={meal.name} style={styles.photo} /> : null}<Text shade="soft">{showDateTime(meal.eaten_at, zone)}</Text></>}
        actions={<Button look="danger" icon="trash-2" busy={remove.isPending} onPress={() => Alert.alert('Delete this meal?', undefined, [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove.mutate() }])}>Delete meal</Button>}
      />
    </>
  );
}
const styles = StyleSheet.create({ photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16 } });
