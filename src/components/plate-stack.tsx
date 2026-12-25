import { StyleSheet, View } from 'react-native';
import { useColours } from '@/theme';

interface PlateStackProps {
  /** How many pairs of plates are on the bar. */
  pairs: number;
  /** What the bar says, for a screen reader. */
  label: string;
  height?: number;
  /** On a dark panel, in both themes. */
  onIron?: boolean;
}
/** A barbell that gets heavier with every thing that is done. It is KTB's picture for "how much". */
export function PlateStack({ pairs, label, height = 84, onIron = false }: PlateStackProps) {
  const colours = useColours();
  const looks = [[colours.plate.red, 1], [colours.plate.blue, 0.9], [colours.food, 0.8], [colours.done, 0.7], [colours.plate.red, 0.6], [colours.plate.blue, 0.52], [colours.food, 0.45]] as const;
  const shown = looks.slice(0, pairs);
  const edge = onIron ? colours.iron : colours.chalk;
  const side = (direction: 'row' | 'row-reverse') => (
    <View style={[styles.side, { flexDirection: direction }]}>
      <View style={[styles.collar, { backgroundColor: colours.edge, height: height * 0.32 }]} />
      {shown.map(([colour, size], index) => <View key={index} style={{ width: height * 0.17, height: height * size, borderRadius: 5, backgroundColor: colour, borderWidth: 1, borderColor: edge }} />)}
    </View>
  );
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.bar, { height }]}>
      <View style={[styles.steel, { backgroundColor: colours.edge }]} />
      {side('row-reverse')}
      <View style={{ width: height * 0.9 }} />
      {side('row')}
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, alignItems: 'center' },
  collar: { width: 7, borderRadius: 2 },
  steel: { position: 'absolute', left: 0, right: 0, height: 8, borderRadius: 2 },
});
