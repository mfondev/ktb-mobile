import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LineChart } from '@/components/line-chart';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useMeasurements, useProfile } from '@/features/data';
import { latestOf, type Part, parts } from '@/features/progress/parts';
import { showShortDate } from '@/lib/dates';
import { formatLength } from '@/lib/shared';

export default function MeasurementsScreen() {
  const query = useMeasurements();
  const { length_unit: unit, time_zone: zone } = useProfile();
  const [part, setPart] = useState<Part>('waist_cm');
  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching} footer={<Button size="big" icon="plus" onPress={() => router.push('/sheet/measurements')}>Add measurements</Button>}>
      <Loaded query={query}>
        {(all) => {
          if (!all.length) return <Empty art="progress" title="Nothing measured yet">Pick one or two parts. You do not have to measure them all.</Empty>;
          const newest = [...all].sort((a, b) => b.measured_at.localeCompare(a.measured_at));
          const line = all.flatMap((entry) => { const value = entry[part]; return value === null ? [] : [{ at: Date.parse(entry.measured_at), value }]; }).sort((a, b) => a.at - b.at);
          const latest = latestOf(all, part);
          return (
            <>
              <View style={styles.block}>
                <Choices label="Which part" value={part} onChange={setPart} options={parts.map(({ key, label }) => ({ value: key, label }))} />
                {latest === null ? <Text shade="soft">You have not measured this part yet.</Text> : line.length < 2 ? <Text look="giant">{formatLength(latest, unit)}</Text> : null}
                {line.length > 1 ? <LineChart title={parts.find((item) => item.key === part)?.label ?? ''} points={line} format={(value) => formatLength(value, unit)} formatDate={(at) => showShortDate(at, zone)} /> : null}
              </View>
              <Section title="Entries">{newest.map((entry, index) => <Row key={entry.id} title={showShortDate(entry.measured_at, zone)} about={[...parts.flatMap(({ key, label }) => { const value = entry[key]; return value === null ? [] : [`${label} ${formatLength(value, unit)}`]; }), ...(entry.note ? [entry.note] : [])].join(', ')} onPress={() => router.push({ pathname: '/sheet/measurements', params: { id: entry.id } })} hint="Changes this entry" last={index === newest.length - 1} />)}</Section>
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ block: { gap: 16 } });
