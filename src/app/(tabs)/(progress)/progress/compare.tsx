import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useBodyPhotos, useProfile } from '@/features/data';
import { poses } from '@/features/progress/parts';
import { usePrivateScreen } from '@/features/progress/private';
import { CompareSlider } from '@/features/progress/slider';
import { showDate, showShortDate } from '@/lib/dates';
import type { Pose } from '@/services/schemas';

export default function Compare() {
  const params = useLocalSearchParams<{ pose?: Pose }>();
  const query = useBodyPhotos();
  const { time_zone: zone, hide_body_photos: hide } = useProfile();
  const [pose, setPose] = useState<Pose>(params.pose ?? 'front');
  const [first, setFirst] = useState<string>();
  const [second, setSecond] = useState<string>();
  const [shown, setShown] = useState(!hide);
  usePrivateScreen();
  return (
    <Screen>
      <Choices label="Pose" value={pose} onChange={(next) => { setPose(next); setFirst(undefined); setSecond(undefined); }} options={poses} />
      <Loaded query={query}>
        {(all) => {
          const list = all.filter((photo) => photo.pose === pose).sort((a, b) => a.taken_at.localeCompare(b.taken_at));
          const before = list.find((photo) => photo.id === first) ?? list[0];
          const after = list.find((photo) => photo.id === second) ?? list.at(-1);
          if (!before || !after || list.length < 2) return <Empty art="photo" title="Two photos make a comparison">{`Take another ${pose} photo on another day.`}</Empty>;
          if (!shown) return <Button look="secondary" icon="eye" onPress={() => setShown(true)}>Show them now</Button>;
          const options = list.map((photo) => ({ value: photo.id, label: showShortDate(photo.taken_at, zone) }));
          return (
            <>
              <View style={styles.block}>
                <View style={styles.dates}><Text look="label">{showDate(before.taken_at, zone)}</Text><Text look="label">{showDate(after.taken_at, zone)}</Text></View>
                <CompareSlider before={before.photo_id} after={after.photo_id} label={`${pose} photos of ${showDate(before.taken_at, zone)} and ${showDate(after.taken_at, zone)}`} />
              </View>
              <Section title="Left"><Choices label="Left photo" scroll value={before.id} onChange={setFirst} options={options} /></Section>
              <Section title="Right"><Choices label="Right photo" scroll value={after.id} onChange={setSecond} options={options} /></Section>
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ block: { gap: 10 }, dates: { flexDirection: 'row', justifyContent: 'space-between' } });
