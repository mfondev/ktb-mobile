import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Chip } from '@/components/ui/chips';
import { Text } from '@/components/ui/text';
import { restAsk } from '@/features/workouts/asks';
import { useRest } from '@/features/workouts/rest';
import { feel } from '@/lib/haptics';
import { formatDuration } from '@/lib/shared';
import { useColours } from '@/theme';

interface RestBarProps {
  endsAt: string | null;
  seconds: number;
  shared: boolean;
  onRest: (seconds: number | null) => void;
}
/** The rest between two sets. It stands above the controls, and never hides them. */
export function RestBar({ endsAt, seconds, shared, onRest }: RestBarProps) {
  const colours = useColours();
  const ended = useCallback(() => feel.done(), []);
  const left = useRest(endsAt, ended);
  if (!left) return null;
  const part = Math.min(1, left / Math.max(1, seconds));
  return (
    <View style={[styles.wrap, { backgroundColor: colours.iron }]}>
      <View style={[styles.fill, { backgroundColor: colours.onIron, width: `${part * 100}%` }]} />
      <View style={styles.row}>
        <Pressable accessibilityRole="timer" accessibilityLabel={`${shared ? 'Rest for both' : 'Rest'}. ${formatDuration(left)} left.`} accessibilityHint="Opens the rest lengths" onPress={() => restAsk.ask({ seconds }, onRest)} style={styles.time}>
          <Text look="small" style={{ color: colours.ironSoft }}>{shared ? 'Rest for both' : 'Rest'}</Text>
          <Text look="figure" style={[styles.figure, { color: colours.onIron }]}>{formatDuration(left)}</Text>
        </Pressable>
        <Chip label="+30 s" onPress={() => onRest(left + 30)} />
        <Chip label="Skip rest" onPress={() => onRest(null)} />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { borderRadius: 16, overflow: 'hidden' },
  fill: { position: 'absolute', bottom: 0, top: 0, left: 0, opacity: 0.16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 4 },
  time: { flex: 1, minHeight: 52, justifyContent: 'center' },
  figure: { fontSize: 30, lineHeight: 32 },
});
