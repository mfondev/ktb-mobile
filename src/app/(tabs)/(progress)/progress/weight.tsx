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
import { useProfile, useWeights } from '@/features/data';
import { showDateTime, showShortDate } from '@/lib/dates';
import { chartWeights, dayIn, formatWeight } from '@/lib/shared';

const spans = [{ value: 30, label: 'Month' }, { value: 90, label: '3 months' }, { value: 365, label: 'Year' }, { value: 0, label: 'All' }];
export default function WeightScreen() {
  const query = useWeights();
  const { weight_unit: unit, time_zone: zone } = useProfile();
  const [span, setSpan] = useState(90);
  const [now] = useState(() => Date.now());
  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching} footer={<Button size="big" icon="plus" onPress={() => router.push('/sheet/weight')}>Add weight</Button>}>
      <Loaded query={query}>
        {(entries) => {
          if (!entries.length) return <Empty art="progress" title="Your line starts here">Type your weight, or photograph the scale and check the number.</Empty>;
          const inSpan = chartWeights(entries.filter((entry) => !span || now - Date.parse(entry.measured_at) < span * 86_400_000), (time) => dayIn(time, zone));
          const newest = [...entries].sort((a, b) => b.measured_at.localeCompare(a.measured_at));
          const [last] = newest;
          return (
            <>
              <View style={styles.block}>
                {last && inSpan.length < 2 ? <View><Text look="giant">{formatWeight(last.weight_kg, unit)}</Text><Text shade="soft">{showDateTime(last.measured_at, zone)}</Text></View> : null}
                <Choices label="How far back" value={span} onChange={setSpan} options={spans} />
                {inSpan.length > 1 ? <LineChart height={230} title="Your weight" points={inSpan.map((entry) => ({ at: Date.parse(entry.measured_at), value: entry.weight_kg }))} format={(value) => formatWeight(value, unit)} formatDate={(at) => showShortDate(at, zone)} /> : <Text shade="soft">Two entries in this time make a line.</Text>}
              </View>
              <Section title="Entries">{newest.map((entry, index) => <Row key={entry.id} title={formatWeight(entry.weight_kg, unit)} about={[showDateTime(entry.measured_at, zone), entry.source === 'scale_photo' ? 'from a photo' : '', entry.note ?? ''].filter(Boolean).join(', ')} hint="Changes this entry" onPress={() => router.push({ pathname: '/sheet/weight', params: { id: entry.id } })} last={index === newest.length - 1} />)}</Section>
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ block: { gap: 16 } });
