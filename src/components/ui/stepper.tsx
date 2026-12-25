import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { feel } from '@/lib/haptics';
import { formatNumber } from '@/lib/shared';
import { fonts, radius, useColours } from '@/theme';
import { IconButton } from './button';
import { Text } from './text';

interface StepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  decimals?: number;
  /** For the weight of the current set, which is read from a distance. */
  large?: boolean;
  hideLabel?: boolean;
}

/** A number with a plus and a minus. Tap the number to type it. */
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 1000, unit, decimals = 2, large = false, hideLabel = false }: StepperProps) {
  const colours = useColours();
  const [typed, setTyped] = useState<string | null>(null);
  const held = useRef<ReturnType<typeof setInterval>>(undefined);
  const latest = useRef(value);
  useEffect(() => void (latest.current = value), [value]);
  useEffect(() => () => clearInterval(held.current), []);
  const fit = (number: number) => Math.min(max, Math.max(min, Number(number.toFixed(decimals))));
  const move = (direction: 1 | -1) => {
    // The next step lands on a round number, so 51 goes to 52.5 and not to 53.5.
    const steps = latest.current / step;
    const next = fit((direction > 0 ? Math.floor(steps + 1e-6) + 1 : Math.ceil(steps - 1e-6) - 1) * step);
    if (next === latest.current) return;
    latest.current = next;
    feel.tick();
    onChange(next);
  };
  const hold = (direction: 1 | -1) => { held.current = setInterval(() => move(direction), 110); };
  const release = () => clearInterval(held.current);
  const finish = () => {
    if (typed === null) return;
    const number = Number(typed.replace(',', '.'));
    if (typed.trim() && Number.isFinite(number)) onChange(fit(number));
    setTyped(null);
  };
  const size = large ? 60 : 48;
  return (
    <View style={styles.wrap}>
      {hideLabel ? null : <Text look="label">{label}</Text>}
      <View
        style={[styles.box, { borderColor: colours.edge, backgroundColor: colours.surface }]}
        accessible={typed === null}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: `${formatNumber(value, decimals)}${unit ? ` ${unit}` : ''}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => move(nativeEvent.actionName === 'increment' ? 1 : -1)}>
        <IconButton icon="minus" label={`Less ${label.toLowerCase()}`} size={size} disabled={value <= min} onPress={() => move(-1)} onLongPress={() => hold(-1)} onPressOut={release} />
        <View style={styles.value}>
          <TextInput
            style={[styles.number, large && styles.large, { color: colours.ink }]}
            value={typed ?? formatNumber(value, decimals).replace(',', '')}
            keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
            selectTextOnFocus
            maxFontSizeMultiplier={1.25}
            selectionColor={colours.focus}
            accessibilityLabel={label}
            onFocus={() => setTyped(formatNumber(value, decimals).replace(',', ''))}
            onChangeText={setTyped}
            onBlur={finish}
            onSubmitEditing={finish}
          />
          {unit ? <Text look={large ? 'strong' : 'label'} shade="soft" maxFontSizeMultiplier={1.4}>{unit}</Text> : null}
        </View>
        <IconButton icon="plus" label={`More ${label.toLowerCase()}`} size={size} disabled={value >= max} onPress={() => move(1)} onLongPress={() => hold(1)} onPressOut={release} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderRadius: radius.control },
  value: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4 },
  number: { fontFamily: fonts.figure, fontSize: 22, textAlign: 'right', minWidth: 40, paddingVertical: 4, fontVariant: ['tabular-nums'] },
  large: { fontSize: 34, letterSpacing: -0.6 },
});
