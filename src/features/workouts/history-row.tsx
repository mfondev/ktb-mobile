import { router } from 'expo-router';
import { Icon } from '@/components/ui/icon';
import { Avatar } from '@/components/ui/photo';
import { Row } from '@/components/ui/row';
import { useProfile } from '@/features/data';
import { showShortDate } from '@/lib/dates';
import { formatWeight } from '@/lib/shared';
import type { SessionSummary } from '@/services/schemas';

/** A finished workout in a list. */
export function HistoryRow({ session, last }: { session: SessionSummary; last: boolean }) {
  const { time_zone: zone, weight_unit: unit } = useProfile();
  const { partner } = session;
  const about = [showShortDate(session.finished_at ?? session.created_at, zone), `${session.set_count} sets`, session.volume_kg ? `${formatWeight(session.volume_kg, unit, 0)} lifted` : '', partner ? `with ${partner.name}` : ''].filter(Boolean).join(', ');
  return <Row title={session.name} about={about} start={partner ? <Avatar name={partner.name} colour={partner.plate_colour} photo={partner.avatar_id} size={36} /> : <Icon name="dumbbell" />} onPress={() => router.push({ pathname: '/together/summary/[id]', params: { id: session.id } })} last={last} />;
}
