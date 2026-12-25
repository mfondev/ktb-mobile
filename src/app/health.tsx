import { Redirect } from 'expo-router';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import type { IconName } from '@/components/ui/icon';
import { SampleTag } from '@/components/ui/notice';
import { Row, Section, SwitchRow } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/features/data';
import { healthKinds, healthSource, useHealth } from '@/features/health/use-health';
import { leave } from '@/lib/leave';
import { formatNumber, formatWeight, timeAgo, type WeightUnit } from '@/lib/shared';
import type { HealthKind, HealthReading } from '@/services/health';
import { useColours } from '@/theme';

const about: Record<HealthKind, { title: string; why: string; icon: IconName; show: (value: number, unit: WeightUnit, week: number[]) => string }> = {
  workouts: { title: 'Workouts', why: 'Counts runs and classes in your week', icon: 'dumbbell', show: (_value, _unit, week) => `${week.reduce((sum, day) => sum + day, 0)} in seven days` },
  steps: { title: 'Steps', why: 'Shows how active a rest day was', icon: 'footprints', show: (value) => formatNumber(value, 0) },
  active_calories: { title: 'Active calories', why: 'Sits next to what you ate', icon: 'flame', show: (value) => `${formatNumber(value, 0)} kcal` },
  exercise_minutes: { title: 'Exercise minutes', why: 'Adds to your weekly consistency', icon: 'timer', show: (value) => `${value} min` },
  weight: { title: 'Weight', why: 'Saves typing it twice', icon: 'scale', show: (value, unit) => formatWeight(value, unit) },
  heart_rate: { title: 'Workout heart rate', why: 'Shows how hard a workout was', icon: 'heart-pulse', show: (value) => `${value} bpm last time` },
};

function Reading({ reading, last }: { reading: HealthReading; last: boolean }) {
  const { progress, sunken } = useColours();
  const { weight_unit: unit } = useProfile();
  const { title, show, icon } = about[reading.kind];
  const low = reading.kind === 'weight' ? Math.min(...reading.week) - 1 : 0;
  const most = Math.max(...reading.week, low + 1);
  return (
    <Row title={title} about={show(reading.value, unit, reading.week)} icon={icon} last={last} end={
      <View style={styles.bars} accessible={false} importantForAccessibility="no-hide-descendants">
        {reading.week.map((value, index) => <View key={index} style={[styles.bar, { height: 4 + ((value - low) / (most - low)) * 30, backgroundColor: value > low ? progress : sunken }]} />)}
      </View>
    } />
  );
}

/** What KTB would read from Apple Health, and why. For now it shows sample data and asks for nothing. */
export default function Health() {
  const { choice, available, readings, connect, sync, toggle, disconnect, forget } = useHealth();
  if (Platform.OS !== 'ios') return <Redirect href="/today" />;
  const choices = (
    <Section title="What KTB may read">
      {healthKinds.map((kind, index) => <SwitchRow key={kind} title={about[kind].title} about={about[kind].why} value={choice.kinds.includes(kind)} onChange={() => toggle(kind)} last={index === healthKinds.length - 1} />)}
    </Section>
  );
  const confirmDelete = () => Alert.alert('Delete imported data?', 'KTB forgets everything it read. Apple Health itself does not change.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: forget }]);
  return (
    <Screen>
      <Loaded query={available} skeleton={<Skeleton block={120} />}>
        {(works) => !works ? <Empty art="progress" title="Not available on this phone" action={<Button onPress={leave}>Go back</Button>}>Apple Health is not on this device. Everything else in KTB works without it.</Empty> : !choice.connected ? (
          <>
            <View style={styles.words}>
              <SampleTag>{healthSource.label}</SampleTag>
              <Text look="hero">Your phone already counts</Text>
              <Text shade="soft">KTB would read these from Apple Health and never write to it. Only you see them, and no partner ever does. This version shows sample data and does not ask your iPhone for anything.</Text>
            </View>
            {choices}
            <Button size="big" disabled={choice.kinds.length === 0} onPress={connect}>Connect sample data</Button>
            {choice.imported ? <Button look="danger" onPress={confirmDelete}>Delete imported data</Button> : null}
          </>
        ) : (
          <>
            <View style={styles.words}>
              <SampleTag>{healthSource.label}</SampleTag>
              <Text shade="soft">{choice.syncedAt ? `Last synced ${timeAgo(choice.syncedAt)}` : 'Not synced yet'}</Text>
            </View>
            {choice.imported ? (
              <Loaded query={readings}>
                {(list) => list.length ? <Section title="Today">{list.map((reading, index) => <Reading key={reading.kind} reading={reading} last={index === list.length - 1} />)}</Section> : <Empty art="progress" title="No data found">{choice.kinds.length ? 'Apple Health has nothing for these types yet.' : 'Turn on at least one type below.'}</Empty>}
              </Loaded>
            ) : <Empty art="progress" title="Imported data deleted">Sync again whenever you like.</Empty>}
            <Button look="secondary" icon="refresh-cw" onPress={sync}>Sync now</Button>
            {choices}
            <ButtonRow>
              <Button look="secondary" onPress={disconnect}>Disconnect</Button>
              <Button look="danger" disabled={!choice.imported} onPress={confirmDelete}>Delete data</Button>
            </ButtonRow>
          </>
        )}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ words: { gap: 10 }, bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 36 }, bar: { width: 7, borderRadius: 2 } });
