import { router } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { useHistory, useProfile } from '@/features/data';
import { HistoryRow } from '@/features/workouts/history-row';
import { monthOf } from '@/lib/dates';
import type { SessionSummary } from '@/services/schemas';

export default function History() {
  const query = useHistory();
  const { time_zone: zone } = useProfile();
  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <Loaded query={query}>
        {(sessions) => {
          if (!sessions.length) return <Empty art="bar" title="No workouts yet" action={<Button onPress={() => router.push({ pathname: '/workout/new', params: { mode: 'solo' } })}>Start workout</Button>}>Each finished workout is kept here, with every set.</Empty>;
          const months = new Map<string, SessionSummary[]>();
          for (const session of sessions) {
            const month = monthOf(session.finished_at ?? session.created_at, zone);
            months.set(month, [...(months.get(month) ?? []), session]);
          }
          return [...months].map(([month, list]) => <Section key={month} title={month}>{list.map((session, index) => <HistoryRow key={session.id} session={session} last={index === list.length - 1} />)}</Section>);
        }}
      </Loaded>
    </Screen>
  );
}
