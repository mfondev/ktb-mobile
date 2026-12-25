import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';
import { useColours } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface RowProps {
  title: string;
  about?: string;
  /** Before the words: an avatar, an icon or a small picture. */
  start?: ReactNode;
  icon?: IconName;
  /** After the words: a number, a badge or a button. */
  end?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  label?: string;
  hint?: string;
  last?: boolean;
  /** The most lines that `about` may take, for text that people wrote themselves. */
  aboutLines?: number;
}
/** From this text size on, `end` goes under the words: beside them it would squeeze them into a thin column. */
const largeText = 1.5;
/** A row of a list, with a thin line below it instead of a card around it. */
export function Row({ title, about, start, icon, end, onPress, danger = false, label, hint, last = false, aboutLines }: RowProps) {
  const colours = useColours();
  const endBelow = useWindowDimensions().fontScale >= largeText && Boolean(end);
  const content = (
    <>
      {start ?? (icon ? <Icon name={icon} colour={danger ? colours.danger : colours.ink} /> : null)}
      <View style={styles.words}>
        <Text look="strong" shade={danger ? 'danger' : 'ink'}>{title}</Text>
        {about ? <Text look="small" shade="soft" numberOfLines={aboutLines}>{about}</Text> : null}
        {endBelow ? <View style={styles.below}>{end}</View> : null}
      </View>
      {endBelow ? null : end}
      {onPress && !end ? <Icon name="chevron-right" size={18} colour={colours.soft} /> : null}
    </>
  );
  const line = { borderBottomColor: colours.line, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth * 2 };
  if (!onPress) return <View style={[styles.row, line]}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? [title, about].filter(Boolean).join('. ')} accessibilityHint={hint} onPress={onPress} style={({ pressed }) => [styles.row, line, pressed && { backgroundColor: colours.sunken }]}>
      {content}
    </Pressable>
  );
}

/** A setting that is on or off. The whole row works, not only the small switch. */
export function SwitchRow({ title, about, value, onChange, last, disabled }: { title: string; about?: string; value: boolean; onChange: (value: boolean) => void; last?: boolean; disabled?: boolean }) {
  const colours = useColours();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value, disabled }} accessibilityLabel={title} accessibilityHint={about} disabled={disabled} onPress={() => onChange(!value)} style={[styles.row, { borderBottomColor: colours.line, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth * 2 }]}>
      <View style={styles.words}>
        <Text look="strong">{title}</Text>
        {about ? <Text look="small" shade="soft">{about}</Text> : null}
      </View>
      <View pointerEvents="none"><Switch value={value} trackColor={{ true: colours.done, false: colours.edge }} thumbColor="#ffffff" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" /></View>
    </Pressable>
  );
}

/** A part of a screen with its own heading. */
export function Section({ title, action, children, flush = false }: { title?: string; action?: ReactNode; children: ReactNode; flush?: boolean }) {
  return (
    <View style={flush ? styles.flush : styles.section}>
      {title ? <View style={styles.heading}><Text look="heading" style={styles.grow}>{title}</Text>{action}</View> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10 },
  words: { flex: 1, gap: 1 },
  below: { alignItems: 'flex-start', marginTop: 6 },
  section: { gap: 12 },
  flush: { gap: 2 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
});
