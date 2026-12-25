import { router, Stack } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { LineChart } from '@/components/line-chart';
import { Button, ButtonRow } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Avatar } from '@/components/ui/photo';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useDashboard, useProfile } from '@/features/data';
import { Hero } from '@/features/home/hero';
import { NoticeRow } from '@/features/home/notices';
import { showShortDate } from '@/lib/dates';
import { chartWeights, dayIn, formatNumber, formatWeight, mealTotals, timeAgo } from '@/lib/shared';
import type { Dashboard } from '@/services/schemas';
import { useColours } from '@/theme';

/** For a new account: what to do first, with a tick for what is done. */
function FirstSteps({ data }: { data: Dashboard }) {
  const { done } = useColours();
  const steps = [
    { title: 'Finish your first workout', about: 'Pick exercises, or start with a ready one', ok: data.finished.length > 0, go: () => router.push({ pathname: '/workout/new', params: { mode: 'solo' } }) },
    { title: 'Add a training partner', about: 'By username, link or QR code', ok: data.people.length > 0, go: () => router.push('/partners') },
    { title: 'Write down your weight', about: 'Type it, or photograph the scale', ok: data.weights.length > 0, go: () => router.push('/sheet/weight') },
    { title: 'Add a meal', about: 'Describe it or take a photo', ok: data.meals.length > 0, go: () => router.push('/meal/add') },
  ];
  if (steps.every((step) => step.ok) || data.finished.length > 0) return null;
  return (
    <Section title="First steps">
      {steps.map(({ title, about, ok, go }, index) => <Row key={title} title={title} about={ok ? 'Done' : about} icon={ok ? undefined : 'plus'} start={ok ? <Icon name="check" colour={done} weight={3} /> : undefined} onPress={go} last={index === steps.length - 1} />)}
    </Section>
  );
}

function FoodToday({ data }: { data: Dashboard }) {
  const { hide_calories: hidden } = useProfile();
  const { food, sunken, soft } = useColours();
  const total = mealTotals(data.meals.flatMap((meal) => meal.meal_items));
  const grams = [['Protein', total.protein_g], ['Carbs', total.carbs_g], ['Fat', total.fat_g]] as const;
  const names = data.meals.map((meal) => meal.name).join(', ');
  return (
    <Section title="Food today">
      <Pressable accessibilityRole="button" accessibilityHint="Opens Food" onPress={() => router.navigate('/food')} style={styles.block}>
        {data.meals.length === 0 ? <Text shade="soft">Nothing yet today.</Text> : (
          <>
            {hidden ? <Text look="figure">{data.meals.length} {data.meals.length === 1 ? 'meal' : 'meals'}</Text> : <Text look="giant">{formatNumber(total.kcal, 0)}<Text look="body" shade="soft"> kcal</Text></Text>}
            <Text shade="soft" numberOfLines={2}>{names}</Text>
            {hidden ? null : (
              <View style={styles.grams}>
                {grams.map(([name, value]) => (
                  <View key={name} style={styles.gram}>
                    <View style={[styles.track, { backgroundColor: sunken }]}><View style={[styles.part, { backgroundColor: food, width: `${Math.min(100, (value / Math.max(1, total.protein_g + total.carbs_g + total.fat_g)) * 100)}%` }]} /></View>
                    <Text look="small" style={{ color: soft }}>{name} {formatNumber(value, 0)} g</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </Pressable>
    </Section>
  );
}

function WeightTrend({ data }: { data: Dashboard }) {
  const { weight_unit: unit, time_zone: zone, hide_weight: hidden } = useProfile();
  if (hidden || data.weights.length === 0) return null;
  const line = chartWeights(data.weights, (time) => dayIn(time, zone));
  const last = line.at(-1);
  if (!last) return null;
  return (
    <Section title="Weight">
      <Pressable accessibilityRole="button" accessibilityHint="Opens your weight" onPress={() => router.push('/progress/weight')} style={styles.block}>
        <Text look="giant">{formatWeight(last.weight_kg, unit)}</Text>
        <Text shade="soft">{showShortDate(last.measured_at, zone)}</Text>
        {line.length > 1 ? <LineChart plain height={96} title="Your weight" points={line.map((entry) => ({ at: Date.parse(entry.measured_at), value: entry.weight_kg }))} format={(value) => formatWeight(value, unit)} formatDate={(at) => showShortDate(at, zone)} /> : null}
      </Pressable>
    </Section>
  );
}

export default function Today() {
  const query = useDashboard();
  const me = useProfile();
  return (
    <>
      <Stack.Screen options={{ headerRight: () => (
        <Pressable accessibilityRole="button" accessibilityLabel="Settings and profile" hitSlop={8} onPress={() => router.push('/settings')} style={styles.me}><Avatar name={me.name} colour={me.plate_colour} photo={me.avatar_id} size={34} /></Pressable>
      ) }} />
      <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
        <Loaded query={query} skeleton={<Skeleton block={300} rows={3} />}>
          {(data) => {
            const together = data.finished.filter((session) => session.partner).slice(0, 3);
            return (
              <>
                <Hero data={data} />
                {data.notices.length ? <Section title="For you">{data.notices.slice(0, 4).map((notice, index, all) => <NoticeRow key={notice.id} notice={notice} last={index === all.length - 1} />)}</Section> : null}
                <ButtonRow>
                  <Button look="secondary" icon="scale" onPress={() => router.push('/sheet/weight')}>Add weight</Button>
                  <Button look="secondary" icon="utensils" onPress={() => router.push('/meal/add')}>Add food</Button>
                </ButtonRow>
                <FirstSteps data={data} />
                {data.meals.length || data.finished.length ? <FoodToday data={data} /> : null}
                <WeightTrend data={data} />
                {together.length ? (
                  <Section title="With partners">
                    {together.map((session, index) => (
                      <Row key={session.id} title={`${session.name} with ${session.partner?.name ?? ''}`} about={`${timeAgo(session.finished_at ?? session.created_at)}, ${session.set_count} sets`} start={session.partner ? <Avatar name={session.partner.name} colour={session.partner.plate_colour} photo={session.partner.avatar_id} size={44} /> : undefined} onPress={() => router.push({ pathname: '/together/summary/[id]', params: { id: session.id } })} last={index === together.length - 1} />
                    ))}
                  </Section>
                ) : null}
              </>
            );
          }}
        </Loaded>
      </Screen>
    </>
  );
}
const styles = StyleSheet.create({
  me: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  block: { gap: 6 },
  grams: { flexDirection: 'row', gap: 12, marginTop: 8 },
  gram: { flex: 1, gap: 6 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  part: { height: 8, borderRadius: 4 },
});
