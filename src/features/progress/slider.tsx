import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/ui/icon';
import { Photo } from '@/components/ui/photo';
import { useColours } from '@/theme';

/** Two photos on top of each other. The handle uncovers more of the one or the other. */
export function CompareSlider({ before, after, label }: { before: string; after: string; label: string }) {
  const colours = useColours();
  const [width, setWidth] = useState(0);
  const split = useSharedValue(0.5);
  const start = useSharedValue(0.5);
  const drag = Gesture.Pan().activeOffsetX([-6, 6]).failOffsetY([-14, 14])
    .onStart(() => start.set(split.get()))
    .onUpdate(({ translationX }) => split.set(Math.min(1, Math.max(0, start.get() + translationX / Math.max(1, width)))));
  const cover = useAnimatedStyle(() => ({ width: split.get() * width }));
  const handle = useAnimatedStyle(() => ({ transform: [{ translateX: split.get() * width - 24 }] }));
  const move = (by: number) => split.set(withTiming(Math.min(1, Math.max(0, split.get() + by)), { duration: 160 }));
  return (
    <GestureDetector gesture={drag}>
      <View
        accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityHint="Swipe up or down to uncover more of one photo."
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={({ nativeEvent }) => move(nativeEvent.actionName === 'increment' ? 0.1 : -0.1)}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)} style={styles.frame}>
        <Photo id={after} secret alt="" style={styles.photo} />
        <Animated.View style={[styles.cover, cover]}><Photo id={before} secret alt="" style={{ width, height: '100%' }} /></Animated.View>
        <Animated.View style={[styles.handle, handle]}>
          <View style={[styles.line, { backgroundColor: colours.surface }]} />
          <View style={[styles.knob, { backgroundColor: colours.surface }]}><Icon name="chevron-left" size={18} /><Icon name="chevron-right" size={18} /></View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 0.75, borderRadius: 16, overflow: 'hidden' },
  photo: { ...StyleSheet.absoluteFill },
  cover: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  handle: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 48, alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 3 },
  knob: { width: 48, height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
