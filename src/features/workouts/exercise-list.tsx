import { FlashList } from '@shopify/flash-list';
import { type ReactElement, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { Icon } from '@/components/ui/icon';
import { Row } from '@/components/ui/row';
import { Empty, Loaded } from '@/components/ui/state';
import { useExercises } from '@/features/data';
import { equipmentLabels, muscleGroups, type MuscleGroup, muscleLabels } from '@/lib/shared';
import type { Exercise } from '@/services/schemas';
import { ScrollView } from 'react-native-gesture-handler';

interface ExerciseListProps {
  onPress: (exercise: Exercise) => void;
  chosen?: readonly string[];
  /** Below the search field, such as the button for a new exercise. */
  below?: ReactElement;
  bottom?: number;
}
const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

/** The exercise library with search and one filter per muscle group. */
export function ExerciseList({ onPress, chosen, below, bottom = 40 }: ExerciseListProps) {
  const query = useExercises();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'mine' | null>(null);
  const found = useMemo(() => {
    const wanted = words(search);
    return (query.data ?? []).filter((exercise) => {
      if (group === 'mine' ? !exercise.owner_id : group && exercise.muscle_group !== group) return false;
      const text = `${exercise.name} ${muscleLabels[exercise.muscle_group]} ${equipmentLabels[exercise.equipment]}`.toLowerCase();
      return wanted.every((word) => text.includes(word));
    });
  }, [group, query.data, search]);
  const filters = [{ value: null, label: 'All' }, { value: 'mine' as const, label: 'Yours' }, ...muscleGroups.map((value) => ({ value, label: muscleLabels[value] }))];
  return (
    <FlashList
      data={found}
      keyExtractor={(exercise) => exercise.id}
      extraData={chosen}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottom }}
      ListHeaderComponent={
        <View style={styles.top}>
          <Field label="Search exercises" value={search} onChangeText={setSearch} placeholder="Bench press, barbell, legs" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.filters} contentContainerStyle={styles.filterRow}>
            {filters.map(({ value, label }) => <Chip key={label} role="radio" label={label} selected={group === value} onPress={() => setGroup(value)} />)}
          </ScrollView>
          {below}
        </View>
      }
      ListEmptyComponent={<Loaded query={query}>{() => <Empty title="Nothing found">Try a shorter word, another filter, or add it as your own exercise.</Empty>}</Loaded>}
      renderItem={({ item }) => {
        const picked = chosen?.includes(item.id);
        return <Row title={item.name} about={`${muscleLabels[item.muscle_group]}, ${equipmentLabels[item.equipment]}${item.owner_id ? ', yours' : ''}`} label={picked ? `${item.name}, chosen` : undefined} end={chosen ? <Icon name={picked ? 'check' : 'plus'} weight={picked ? 3 : 2.25} /> : undefined} onPress={() => onPress(item)} />;
      }}
    />
  );
}
const styles = StyleSheet.create({ top: { gap: 14, paddingBottom: 8 }, filters: { marginHorizontal: -20 }, filterRow: { gap: 8, paddingHorizontal: 20 } });
