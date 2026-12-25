import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import type { PlateColour } from '@/lib/shared';
import { useAccess, useColours } from '@/theme';

export interface BarSide {
  colour: PlateColour;
  /** How much of this side is full, from 0 to 1. */
  fill: number;
}

const settle = { duration: 260, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };

/** One half of the bar. The colour comes in from the outside and moves towards the middle. */
function Half({ side, end, height }: { side: BarSide; end: 'left' | 'right'; height: number }) {
  const colours = useColours();
  const reduceMotion = useAccess((state) => state.reduceMotion);
  const fill = useSharedValue(side.fill);
  useEffect(() => fill.set(reduceMotion ? side.fill : height > 24 ? withSpring(side.fill, { damping: 17, stiffness: 150, mass: 0.9 }) : withTiming(side.fill, settle)), [fill, height, reduceMotion, side.fill]);
  const filled = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0, fill.get()) }] }));
  return (
    <View style={styles.half}>
      <Animated.View style={[styles.fill, { backgroundColor: colours.plate[side.colour], transformOrigin: end }, filled]} />
      {/* A line at the edge of the colour, so that the amount can be seen without telling colours apart. */}
      {side.fill > 0 && side.fill < 1 ? <View style={[styles.mark, { backgroundColor: colours.onIron }, end === 'left' ? { left: `${side.fill * 100}%`, marginLeft: -2 } : { right: `${side.fill * 100}%`, marginRight: -2 }]} /> : null}
    </View>
  );
}

/**
 * KTB's split bar. Two people fill one bar from its two ends. When both sides are full it locks together.
 * The large one is a loaded barbell, with a plate at each end in each person's colour.
 */
interface SplitBarProps {
  left: BarSide;
  right?: BarSide | null;
  height?: number;
  /** Both people are through this set. The bar locks, even when someone stopped short. */
  locked?: boolean;
  label: string;
}
export function SplitBar({ left, right, height = 14, locked: done, label }: SplitBarProps) {
  const colours = useColours();
  const reduceMotion = useAccess((state) => state.reduceMotion);
  const large = height > 24;
  const full = left.fill >= 1 && (!right || right.fill >= 1);
  const locked = done ?? full;
  const wasLocked = useRef(locked);
  const scale = useSharedValue(1);
  const seam = useSharedValue(full ? 0 : 1);
  useEffect(() => {
    seam.set(reduceMotion ? (full ? 0 : 1) : withTiming(full ? 0 : 1, { duration: 180 }));
    if (locked && !wasLocked.current && !reduceMotion) scale.set(withSequence(withTiming(0.955, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 260 })));
    wasLocked.current = locked;
  }, [full, locked, reduceMotion, scale, seam]);
  const whole = useAnimatedStyle(() => ({ transform: [{ scaleX: scale.get() }, { scaleY: 2 - scale.get() }] }));
  const seamStyle = useAnimatedStyle(() => ({ opacity: seam.get() }));

  const plates = (side: BarSide, end: 'left' | 'right') => {
    const stack = [0.92, 1.5].map((size, index) => <View key={size} style={{ width: 11 + index * 3, height: height * size, borderRadius: 4, backgroundColor: colours.plate[side.colour], borderWidth: 1, borderColor: colours.chalk }} />);
    return <View style={styles.plates}><View style={[styles.sleeve, { backgroundColor: colours.edge }]} />{end === 'left' ? stack : stack.toReversed()}<View style={[styles.sleeve, { backgroundColor: colours.edge }]} /></View>;
  };
  return (
    <Animated.View accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.bar, large && { height: height * 1.5 }, whole]}>
      {large ? plates(left, 'left') : null}
      <View style={[styles.track, { height, borderRadius: large ? 6 : height / 2, backgroundColor: colours.iron, borderColor: colours.iron }]}>
        <Half side={left} end="left" height={height} />
        {right ? <><Animated.View style={[styles.seam, { backgroundColor: colours.onIron }, seamStyle]} /><Half side={right} end="right" height={height} /></> : null}
      </View>
      {large ? plates(right ?? left, 'right') : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  track: { flex: 1, flexDirection: 'row', overflow: 'hidden', borderWidth: 2 },
  half: { flex: 1 },
  fill: { ...StyleSheet.absoluteFill },
  mark: { position: 'absolute', top: 0, bottom: 0, width: 3 },
  seam: { width: 2 },
  plates: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  sleeve: { width: 7, height: 10 },
});
