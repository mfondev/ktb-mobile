import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, type PressableProps, StyleSheet, View } from 'react-native';
import type { PlateColour } from '@/lib/shared';
import { fonts, radius, target, useColours } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  children: string;
  look?: 'primary' | 'secondary' | 'quiet' | 'danger';
  /** Fills the button with a person's colour, for the one action that is theirs. */
  plate?: PlateColour;
  size?: 'normal' | 'big' | 'done';
  icon?: IconName;
  busy?: boolean;
}

/** One button for everything. `big` is for the main action of a workout, and `done` for finishing a set. */
export function Button({ children, look = 'primary', plate, size = 'normal', icon, busy = false, disabled, ...props }: ButtonProps) {
  const colours = useColours();
  const off = Boolean(disabled) || busy;
  const solid = plate !== undefined || look === 'primary';
  const fill = plate ? colours.plate[plate] : look === 'primary' ? colours.action : look === 'quiet' ? 'transparent' : colours.surface;
  const text = plate ? colours.onPlate[plate] : look === 'primary' ? colours.onAction : look === 'danger' ? colours.danger : colours.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      {...props}
      style={({ pressed }) => [
        styles.button,
        { minHeight: target[size], backgroundColor: fill, borderColor: solid || look === 'quiet' ? 'transparent' : look === 'danger' ? colours.danger : colours.edge },
        size !== 'normal' && styles.big,
        pressed && styles.pressed,
        off && !busy && styles.off,
      ]}>
      {busy ? <ActivityIndicator color={text} /> : icon ? <Icon name={icon} colour={text} size={size === 'done' ? 28 : 22} weight={size === 'done' ? 3 : 2.25} /> : null}
      <Text style={[styles.text, { color: text }, size === 'big' && styles.bigText, size === 'done' && styles.doneText]} maxFontSizeMultiplier={1.6}>{children}</Text>
    </Pressable>
  );
}

/** A round button with only an icon. `label` says what it does. */
export function IconButton({ icon, label, colour, fill, size = target.normal, iconSize, filled, ...props }: Omit<PressableProps, 'children' | 'style'> & { icon: IconName; label: string; colour?: string; fill?: string; size?: number; iconSize?: number; filled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(props.disabled) }}
      hitSlop={4}
      {...props}
      style={({ pressed }) => [styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: fill }, pressed && styles.pressed, props.disabled && styles.off]}>
      <Icon name={icon} colour={colour} filled={filled} size={iconSize ?? Math.round(size * 0.48)} />
    </Pressable>
  );
}

export function ButtonRow({ children, even = false }: { children: ReactNode; even?: boolean }) {
  return <View style={[styles.row, even && styles.even]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.control, borderWidth: 2 },
  big: { borderRadius: 16 },
  text: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, textAlign: 'center', flexShrink: 1 },
  bigText: { fontSize: 19, lineHeight: 24 },
  doneText: { fontFamily: fonts.heading, fontSize: 21, lineHeight: 26 },
  pressed: { transform: [{ scale: 0.975 }], opacity: 0.88 },
  off: { opacity: 0.45 },
  round: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  even: { justifyContent: 'space-evenly' },
});
