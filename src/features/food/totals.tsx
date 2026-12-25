import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/features/data';
import { describeEstimate, formatNumber, type MealItem, mealTotals } from '@/lib/shared';

/** The sum of some foods: calories with an honest range, then protein, carbs and fat. */
export function Totals({ items, large = false }: { items: MealItem[]; large?: boolean }) {
  const { hide_calories: hidden } = useProfile();
  const total = mealTotals(items);
  const grams = [['Protein', total.protein_g], ['Carbs', total.carbs_g], ['Fat', total.fat_g]] as const;
  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite">
      {hidden ? <Text shade="soft">Calories are hidden. You can show them in Settings.</Text> : large ? (
        <View>
          <Text look="giant">{formatNumber(total.kcal, 0)}<Text look="body" shade="soft"> kcal</Text></Text>
          {total.kcal_high > total.kcal_low ? <Text shade="soft">Likely {formatNumber(total.kcal_low, 0)} to {formatNumber(total.kcal_high, 0)}</Text> : null}
        </View>
      ) : <Text look="strong">{describeEstimate(total)}</Text>}
      <View style={styles.grams}>{grams.map(([name, value]) => <View key={name} style={styles.gram}><Text look="figure" style={styles.number}>{formatNumber(value, 0)} g</Text><Text look="small" shade="soft">{name}</Text></View>)}</View>
    </View>
  );
}
const styles = StyleSheet.create({ wrap: { gap: 12 }, grams: { flexDirection: 'row', gap: 12 }, gram: { flex: 1 }, number: { fontSize: 22, lineHeight: 27 } });
