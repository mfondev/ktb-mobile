import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useDashboard } from '@/features/data';
import { formatDuration } from '@/lib/shared';
import type { SessionSummary } from '@/services/schemas';
import { useColours } from '@/theme';
import { useRest } from './rest';
import { nextSetOf } from './target';
import { useSession } from './use-session';

/** The workout that is going on now, if there is one. */
export function useRunningWorkout(): SessionSummary | undefined {
  return useDashboard().data?.open.find((session) => session.status === 'live' && session.my_state === 'joined');
}
export const sessionHref = (session: Pick<SessionSummary, 'id' | 'mode'>) => ({ pathname: session.mode === 'solo' ? ('/workout/[id]' as const) : ('/together/[id]' as const), params: { id: session.id } });

const Placed = (props: { session: SessionSummary }) => <Content {...props} compact={NativeTabs.BottomAccessory.usePlacement() === 'inline'} />;
/** The running workout above the tabs: which set is next, and how long the rest still is. */
export const RunningWorkout = ({ session, accessory = false }: { session: SessionSummary; accessory?: boolean }) => (accessory ? <Placed session={session} /> : <Content session={session} />);

function Content({ session, compact = false }: { session: SessionSummary; compact?: boolean }) {
  const colours = useColours();
  const { view, me } = useSession(session.id);
  const rest = useRest(view?.rest_ends_at);
  const next = view ? nextSetOf(view, me.id) : null;
  const title = next ? next.exercise.name : session.name;
  const about = next ? `Set ${next.set} of ${next.exercise.target_sets}` : 'Every set is done';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Workout running. ${title}. ${about}. ${rest ? `Rest, ${formatDuration(rest)} left.` : ''}`} accessibilityHint="Opens the workout" onPress={() => router.push(sessionHref(session))} style={[styles.row, compact && styles.compact]}>
      <View style={[styles.dot, { backgroundColor: colours.action }]}><Icon name="dumbbell" size={compact ? 14 : 18} colour={colours.onAction} /></View>
      <View style={styles.words}>
        <Text look="label" numberOfLines={1} maxFontSizeMultiplier={1.3}>{title}</Text>
        {compact ? null : <Text look="small" shade="soft" numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.about}>{about}</Text>}
      </View>
      {rest ? <Text look="figure" style={styles.rest} maxFontSizeMultiplier={1.2}>{formatDuration(rest)}</Text> : <Icon name="chevron-right" size={18} colour={colours.soft} />}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 48, flex: 1 },
  compact: { gap: 8 },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
  about: { fontSize: 13, lineHeight: 16 },
  rest: { fontSize: 20, lineHeight: 26 },
});
