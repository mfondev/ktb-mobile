import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { LinearTransition, SlideInLeft, SlideInRight, ReduceMotion } from 'react-native-reanimated';
import { useColours } from '@/theme';

/** Progress as a bar that gets heavier: one pair of plates for each question that is answered. */
export function BarSteps({ step, steps }: { step: number; steps: number }) {
  const { width } = useWindowDimensions();
  const colours = useColours();
  const looks = [[colours.plate.red, 84], [colours.plate.blue, 74], [colours.food, 64], [colours.done, 54], [colours.edge, 44], [colours.soft, 36], [colours.plate.red, 30]] as const;
  const side = (end: 'left' | 'right') => (
    <View style={[styles.side, end === 'left' ? styles.left : styles.right]}>
      {looks.slice(0, step).map(([colour, height], index) => (
        <Animated.View key={index} layout={LinearTransition.duration(200)} entering={(end === 'left' ? SlideInLeft : SlideInRight).duration(360).reduceMotion(ReduceMotion.System)} style={[styles.plate, { height, backgroundColor: colour, borderColor: colours.chalk }]} />
      ))}
    </View>
  );
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Question ${step + 1} of ${steps}`} accessibilityValue={{ min: 0, max: steps, now: step }} style={[styles.bar, { width }]}>
      <View style={[styles.steel, { backgroundColor: colours.edge }]} />
      {side('left')}
      <View style={styles.grip} />
      {side('right')}
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { height: 92, marginHorizontal: -24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  steel: { position: 'absolute', left: 0, right: 0, height: 9 },
  // The inside plate is the first one, so the left side runs from the middle outwards.
  side: { alignItems: 'center', flex: 1, gap: 1 },
  left: { flexDirection: 'row-reverse' },
  right: { flexDirection: 'row' },
  plate: { width: 17, borderRadius: 5, borderWidth: 1 },
  grip: { width: 96 },
});
