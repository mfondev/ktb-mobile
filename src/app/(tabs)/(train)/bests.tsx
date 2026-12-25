import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useBests, useProfile } from '@/features/data';
import { showShortDate } from '@/lib/dates';
import { formatDuration, formatLoad, muscleGroups, muscleLabels } from '@/lib/shared';
import type { PersonalBest } from '@/services/schemas';
import type { WeightUnit } from '@/lib/shared';

const best = (item: PersonalBest, unit: WeightUnit): string => (item.best_weight_kg ? formatLoad(item.best_weight_kg, unit) : item.best_seconds ? formatDuration(item.best_seconds) : `${item.best_reps ?? 0} reps`);

export default function Bests() {
  const query = useBests();
  const { weight_unit: unit, time_zone: zone } = useProfile();
  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <Loaded query={query}>
        {(all) => all.length === 0 ? <Empty art="bar" title="No bests yet">Finish a workout, and your heaviest and longest sets are kept here.</Empty> : muscleGroups.map((group) => {
          const list = all.filter((item) => item.muscle_group === group);
          return list.length ? (
            <Section key={group} title={muscleLabels[group]}>
              {list.map((item, index) => (
                <Row key={item.exercise_id} title={item.name} about={`${item.best_weight_kg && item.best_weight_reps ? `${item.best_weight_reps} reps, ` : ''}last done ${showShortDate(item.last_at, zone)}`} end={<View style={styles.end}><Text look="figure" style={styles.best}>{best(item, unit)}</Text></View>} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.exercise_id } })} last={index === list.length - 1} />
              ))}
            </Section>
          ) : null;
        })}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ end: { alignItems: 'flex-end' }, best: { fontSize: 22, lineHeight: 28 } });
