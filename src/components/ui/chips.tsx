import { type AccessibilityRole, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { fonts, target, useColours } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

export interface Choice<T> {
  value: T;
  label: string;
  icon?: IconName;
}
interface ChipProps {
  label: string;
  icon?: IconName;
  selected?: boolean;
  role?: AccessibilityRole;
  onPress: () => void;
  disabled?: boolean;
}
export function Chip({ label, icon, selected = false, role = 'button', onPress, disabled }: ChipProps) {
  const colours = useColours();
  const text = selected ? colours.chalk : colours.ink;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ selected, checked: role === 'radio' ? selected : undefined, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, { backgroundColor: selected ? colours.ink : colours.surface, borderColor: selected ? colours.ink : colours.edge }, pressed && styles.pressed, disabled && styles.off]}>
      {selected && role === 'radio' ? <Icon name="check" size={16} colour={text} weight={3} /> : icon ? <Icon name={icon} size={18} colour={text} /> : null}
      <Text style={[styles.text, { color: text }]} maxFontSizeMultiplier={1.6}>{label}</Text>
    </Pressable>
  );
}

/** One choice out of a few. Every option stays visible, and the chosen one has a tick as well as a colour. */
export function Choices<T extends string | number | null>({ label, options, value, onChange, scroll = false }: { label: string; options: readonly Choice<T>[]; value: T | undefined; onChange: (value: T) => void; scroll?: boolean }) {
  const chips = options.map((option) => <Chip key={String(option.value)} role="radio" label={option.label} icon={option.icon} selected={option.value === value} onPress={() => onChange(option.value)} />);
  if (scroll)
    return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.scroll} contentContainerStyle={styles.scrollRow} keyboardShouldPersistTaps="handled">{chips}</ScrollView>;
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.wrap}>{chips}</View>;
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: target.normal, paddingHorizontal: 16, borderRadius: 24, borderWidth: 2 },
  text: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  pressed: { transform: [{ scale: 0.96 }] },
  off: { opacity: 0.45 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // The row runs to both edges of the screen, so it is clear that it scrolls.
  scroll: { marginHorizontal: -20, flexGrow: 0 },
  scrollRow: { gap: 8, paddingHorizontal: 20 },
});
