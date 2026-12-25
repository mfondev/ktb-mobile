import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { LineChart } from '@/components/line-chart';
import { Button, ButtonRow } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Photo } from '@/components/ui/photo';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useBodyPhotos, useMeasurements, useProfile, useWeights } from '@/features/data';
import { latestOf, parts, poses } from '@/features/progress/parts';
import { usePrivateScreen } from '@/features/progress/private';
import { showShortDate } from '@/lib/dates';
import { chartWeights, dayIn, formatLength, formatWeight } from '@/lib/shared';
import { useColours } from '@/theme';

export default function Progress() {
  const { weight_unit: unit, length_unit: length, time_zone: zone, hide_weight: noWeight, hide_body_photos: noPhotos } = useProfile();
  const colours = useColours();
  const weights = useWeights();
  const photos = useBodyPhotos();
  const measurements = useMeasurements();
  usePrivateScreen();
  return (
    <Screen onRefresh={() => void Promise.all([weights.refetch(), photos.refetch(), measurements.refetch()])} refreshing={weights.isRefetching}>
      <Section title="Weight">
        {noWeight ? <Row title="Your weight is hidden" about="Change it in Settings" icon="eye-off" onPress={() => router.push('/settings')} last /> : (
          <Loaded query={weights}>
            {(entries) => {
              const line = chartWeights(entries, (time) => dayIn(time, zone));
              const last = line.at(-1);
              if (!last) return <Empty art="progress" title="Your line starts here">Add your weight once, and the chart grows from there.</Empty>;
              return (
                <Pressable accessibilityRole="button" accessibilityHint="Opens every entry" onPress={() => router.push('/progress/weight')} style={styles.block}>
                  <Text look="giant">{formatWeight(last.weight_kg, unit)}</Text>
                  <Text shade="soft">{showShortDate(last.measured_at, zone)}</Text>
                  {line.length > 1 ? <LineChart plain height={110} title="Your weight" points={line.map((entry) => ({ at: Date.parse(entry.measured_at), value: entry.weight_kg }))} format={(value) => formatWeight(value, unit)} formatDate={(at) => showShortDate(at, zone)} /> : null}
                </Pressable>
              );
            }}
          </Loaded>
        )}
        {noWeight ? null : <ButtonRow><Button icon="plus" onPress={() => router.push('/sheet/weight')}>Add weight</Button><Button look="secondary" onPress={() => router.push('/progress/weight')}>All entries</Button></ButtonRow>}
      </Section>

      <Section title="Body photos">
        <Loaded query={photos}>
          {(all) => {
            const newest = poses.map((pose) => all.filter((photo) => photo.pose === pose.value).sort((a, b) => b.taken_at.localeCompare(a.taken_at))[0]);
            if (!all.length) return <Empty art="photo" title="Only you can see these">Take a front, side and back photo now, and compare them later.</Empty>;
            return (
              <Pressable accessibilityRole="button" accessibilityLabel={noPhotos ? 'Body photos, hidden' : 'Your latest body photos'} accessibilityHint="Opens your body photos" onPress={() => router.push('/progress/photos')} style={styles.photos}>
                {newest.map((photo, index) => (
                  <View key={poses[index]?.value} style={[styles.photo, { backgroundColor: colours.sunken }]}>
                    {photo && !noPhotos ? <Photo id={photo.photo_id} secret alt={`${poses[index]?.label ?? ''} photo`} style={styles.fill} /> : <Icon name={noPhotos ? 'eye-off' : 'camera'} colour={colours.soft} />}
                  </View>
                ))}
              </Pressable>
            );
          }}
        </Loaded>
        <ButtonRow><Button look="secondary" icon="camera" onPress={() => router.push({ pathname: '/progress/photos', params: { take: '1' } })}>Take photos</Button>{(photos.data?.length ?? 0) > 1 ? <Button look="secondary" onPress={() => router.push('/progress/compare')}>Compare</Button> : null}</ButtonRow>
      </Section>

      <Section title="Measurements">
        <Loaded query={measurements}>
          {(all) => all.length ? (
            <Pressable accessibilityRole="button" accessibilityHint="Opens your measurements" onPress={() => router.push('/progress/measurements')} style={styles.parts}>
              {parts.map(({ key, label }) => { const value = latestOf(all, key); return value === null ? null : <View key={key} style={styles.part}><Text shade="soft" look="small">{label}</Text><Text look="figure" style={styles.value}>{formatLength(value, length)}</Text></View>; })}
            </Pressable>
          ) : <Text shade="soft">Measure your waist, chest, hips, arms, thighs or neck. One is enough to start.</Text>}
        </Loaded>
        <ButtonRow><Button look="secondary" icon="ruler" onPress={() => router.push('/sheet/measurements')}>Add measurements</Button></ButtonRow>
      </Section>
      {Platform.OS === 'ios' ? <Section title="From your iPhone"><Row title="Apple Health" about="Steps, workouts and more, with sample data" icon="heart-pulse" onPress={() => router.push('/health')} last /></Section> : null}
    </Screen>
  );
}
const styles = StyleSheet.create({
  block: { gap: 6 },
  photos: { flexDirection: 'row', gap: 8 },
  photo: { flex: 1, aspectRatio: 0.66, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  fill: { width: '100%', height: '100%' },
  parts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  part: { width: '33.3%' },
  value: { fontSize: 22, lineHeight: 28 },
});
