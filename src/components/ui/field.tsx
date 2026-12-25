import { type ComponentRef, type Ref, useId, useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { fonts, radius, target, useColours } from '@/theme';
import { Text } from './text';

export interface FieldProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string;
  /** A short unit after the value, such as "kg". */
  unit?: string;
  /** Large type for a number that matters most on the screen. */
  large?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** A text field with a label that never disappears, a clear focus ring, and its error in words. */
export function Field({ label, hint, error, unit, large = false, multiline, style, onFocus, onBlur, ref, ...props }: FieldProps) {
  const colours = useColours();
  const [focused, setFocused] = useState(false);
  const id = useId();
  return (
    <View style={styles.field}>
      <Text look="label" nativeID={id}>{label}</Text>
      <View style={[styles.box, { backgroundColor: colours.surface, borderColor: error ? colours.danger : focused ? colours.focus : colours.edge }, multiline && styles.tall]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityLabelledBy={id}
          accessibilityHint={[error, hint].filter(Boolean).join('. ') || undefined}
          multiline={multiline}
          placeholderTextColor={colours.soft}
          selectionColor={colours.focus}
          maxFontSizeMultiplier={large ? 1.3 : 2}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          {...props}
          style={[styles.input, { color: colours.ink }, large && styles.large, multiline && styles.lines, style]}
        />
        {unit ? <Text look={large ? 'heading' : 'strong'} shade="soft">{unit}</Text> : null}
      </View>
      {error ? <Text look="label" shade="danger" accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text look="small" shade="soft">{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: target.normal + 4, borderWidth: 2, borderRadius: radius.control, paddingHorizontal: 14 },
  tall: { alignItems: 'flex-start' },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 17, paddingVertical: 12 },
  large: { fontFamily: fonts.figure, fontSize: 40, letterSpacing: -0.8, paddingVertical: 8 },
  lines: { minHeight: 96, textAlignVertical: 'top' },
});
