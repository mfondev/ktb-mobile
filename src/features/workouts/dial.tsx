import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { IconButton } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { feel } from '@/lib/haptics';
import type { PlateColour } from '@/lib/shared';
import { useAccess, useColours } from '@/theme';

interface DialProps {
  value: number;
  onChange: (value: number) => void;
  colour: PlateColour;
  step: number;
  max: number;
  /** The number in words, such as "7". */
  shown: string;
  under: string;
}
const largest = 236;
/** What the two buttons, the gaps and the sides of the sheet take. */
const besides = 168;
/** The hole in the middle, as a part of the whole plate. */
const hub = 0.61;
/** Twelve notches fit around a plate, like the hours of a clock. */
const notch = (Math.PI * 2) / 12;

/** A weight plate that turns. Each notch is one rep, with a small click, so it can be set without looking closely. */
export function Dial({ value, onChange, colour, step, max, shown, under }: DialProps) {
  const colours = useColours();
  const size = Math.min(largest, useWindowDimensions().width - besides);
  const reduceMotion = useAccess((state) => state.reduceMotion);
  const turned = useSharedValue((value / step) * notch);
  const angle = useSharedValue(0);
  const held = useSharedValue(false);
  const top = (max / step) * notch;
  const set = (next: number) => {
    if (next === value) return;
    feel.tick();
    onChange(next);
  };
  useEffect(() => {
    if (!held.get()) turned.set(reduceMotion ? (value / step) * notch : withSpring((value / step) * notch, { damping: 18, stiffness: 260 }));
  }, [held, reduceMotion, step, turned, value]);
  useAnimatedReaction(() => Math.round(turned.get() / notch), (now, before) => {
    if (before !== null && now !== before && held.get()) scheduleOnRN(set, now * step);
  });
  const angleAt = (x: number, y: number) => {
    'worklet';
    return Math.atan2(y - size / 2, x - size / 2);
  };
  const turn = Gesture.Pan().minDistance(2)
    .onBegin(({ x, y }) => {
      held.set(true);
      angle.set(angleAt(x, y));
    })
    .onUpdate(({ x, y }) => {
      const now = angleAt(x, y);
      // The shortest way round, so that crossing the left side does not jump a whole turn.
      let moved = now - angle.get();
      if (moved > Math.PI) moved -= Math.PI * 2;
      if (moved < -Math.PI) moved += Math.PI * 2;
      angle.set(now);
      turned.set(Math.min(top, Math.max(0, turned.get() + moved)));
    })
    .onFinalize(() => {
      const rest = Math.round(turned.get() / notch) * notch;
      turned.set(withTiming(rest, { duration: 120 }, () => held.set(false)));
    });
  const plate = useAnimatedStyle(() => ({ transform: [{ rotate: `${turned.get()}rad` }] }));
  const on = colours.onPlate[colour];
  return (
    <View style={styles.row}>
      <IconButton icon="minus" label="One less" size={56} fill={colours.sunken} onPress={() => set(Math.max(0, value - step))} />
      <GestureDetector gesture={turn}>
        <View
          testID="dial"
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={under}
          accessibilityValue={{ text: shown }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => set(Math.min(max, Math.max(0, value + (nativeEvent.actionName === 'increment' ? step : -step))))}
          style={[styles.dial, { width: size, height: size }]}>
          <Animated.View style={[styles.plate, plate]}>
            <Svg width={size} height={size} viewBox="0 0 236 236">
              <Circle cx={118} cy={118} r={117} fill={colours.plate[colour]} />
              <Circle cx={118} cy={118} r={82} fill="none" stroke={on} strokeOpacity={0.28} strokeWidth={2} />
              {Array.from({ length: 12 }, (_, index) => {
                const a = index * notch - Math.PI / 2;
                const long = index === 0;
                return <Line key={index} x1={118 + Math.cos(a) * 110} y1={118 + Math.sin(a) * 110} x2={118 + Math.cos(a) * (long ? 88 : 97)} y2={118 + Math.sin(a) * (long ? 88 : 97)} stroke={on} strokeWidth={long ? 7 : 4} strokeLinecap="round" strokeOpacity={long ? 1 : 0.6} />;
              })}
            </Svg>
          </Animated.View>
          <View style={[styles.hub, { width: size * hub, height: size * hub, backgroundColor: colours.surface }]}>
            <Text look="giant" maxFontSizeMultiplier={1.1}>{shown}</Text>
            <Text look="label" shade="soft" maxFontSizeMultiplier={1.2}>{under}</Text>
          </View>
        </View>
      </GestureDetector>
      <IconButton icon="plus" label="One more" size={56} fill={colours.sunken} onPress={() => set(Math.min(max, value + step))} />
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dial: { alignItems: 'center', justifyContent: 'center' },
  plate: { position: 'absolute' },
  hub: { borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
});
