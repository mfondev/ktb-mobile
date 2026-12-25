import { type ComponentRef, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { fonts, radius, useAccess, useColours } from '@/theme';
import { Text } from './text';

const length = 6;
/** Six large boxes for a login code. One hidden field takes the typing, so pasting and the phone's own suggestion work. */
export function CodeBoxes({ value, onChange, error, disabled = false }: { value: string; onChange: (code: string) => void; error?: string; disabled?: boolean }) {
  const colours = useColours();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const reduceMotion = useAccess((state) => state.reduceMotion);
  const shake = useSharedValue(0);
  useEffect(() => {
    if (!error || reduceMotion) return;
    shake.set(withSequence(...[9, -8, 6, -4, 0].map((x) => withTiming(x, { duration: 55 }))));
  }, [error, reduceMotion, shake]);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  return (
    <View style={styles.wrap}>
      <Text look="label">6-digit code</Text>
      <Animated.View style={moved}>
        <Pressable accessible={false} onPress={() => input.current?.focus()} style={styles.boxes}>
          {Array.from({ length }, (_, index) => {
            const next = index === Math.min(value.length, length - 1) && !disabled;
            return (
              <View key={index} style={[styles.box, { backgroundColor: colours.surface, borderColor: error ? colours.danger : next ? colours.focus : colours.edge }]}>
                <Text look="figure" maxFontSizeMultiplier={1.2}>{value[index] ?? ''}</Text>
              </View>
            );
          })}
          <TextInput
            ref={input}
            testID="code"
            accessibilityLabel="6-digit code"
            style={styles.input}
            value={value}
            editable={!disabled}
            autoFocus
            caretHidden
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            // Longer than six, because a pasted code can have a space or a dash in it.
            maxLength={12}
            onChangeText={(text) => onChange(text.replaceAll(/\D/g, '').slice(0, length))}
          />
        </Pressable>
      </Animated.View>
      {error ? <Text look="label" shade="danger" accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  boxes: { flexDirection: 'row', gap: 8 },
  box: { flex: 1, height: 64, borderWidth: 2, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  input: { ...StyleSheet.absoluteFill, opacity: 0.02, fontFamily: fonts.figure, fontSize: 30, color: 'transparent' },
});
