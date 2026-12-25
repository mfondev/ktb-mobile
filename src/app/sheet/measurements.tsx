import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { SheetScroll } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { keys, useAct, useMeasurements, useProfile } from '@/features/data';
import { latestOf, type Part, parts } from '@/features/progress/parts';
import { leave } from '@/lib/leave';
import { formatLength, formatNumber, fromCm, toCm } from '@/lib/shared';
import { addMeasurement, changeMeasurement, removeMeasurement } from '@/services/progress';
import type { Measurement } from '@/services/schemas';

export default function MeasurementsSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data } = useMeasurements();
  const entry = id ? data?.find((item) => item.id === id) : undefined;
  return <Form key={entry?.id ?? 'new'} entry={entry} all={data ?? []} />;
}

function Form({ entry, all }: { entry?: Measurement; all: Measurement[] }) {
  const { length_unit: unit } = useProfile();
  const shown = (part: Part) => { const value = entry?.[part]; return value == null ? '' : formatNumber(fromCm(value, unit), 1); };
  const [typed, setTyped] = useState(() => Object.fromEntries(parts.map(({ key }) => [key, shown(key)])) as Record<Part, string>);
  const [note, setNote] = useState(entry?.note ?? '');
  const [error, setError] = useState<string>();
  const refresh = [keys.measurements];
  const valueOf = (part: Part): number | null => {
    const text = typed[part].trim().replace(',', '.');
    if (!text) return null;
    // A number that was not touched keeps its exact stored value.
    return text === shown(part) && entry ? entry[part] : toCm(Number(text), unit);
  };
  const save = useAct(() => {
    const body = { waist_cm: valueOf('waist_cm'), chest_cm: valueOf('chest_cm'), hips_cm: valueOf('hips_cm'), arms_cm: valueOf('arms_cm'), thighs_cm: valueOf('thighs_cm'), neck_cm: valueOf('neck_cm'), note: note.trim() || null, measured_at: entry?.measured_at ?? new Date().toISOString() };
    return entry ? changeMeasurement(entry.id, body) : addMeasurement(body);
  }, { refresh, done: 'Measurements saved', onDone: leave });
  const remove = useAct(() => removeMeasurement(entry?.id ?? ''), { refresh, done: 'Entry deleted', onDone: leave });
  const submit = () => {
    const values = parts.map(({ key }) => valueOf(key)).filter((value) => value !== null);
    if (!values.length) return setError('Fill in at least one');
    if (values.some((value) => !(value >= 10 && value <= 300))) return setError('One of the numbers does not look right');
    save.mutate();
  };
  return (
    <SheetScroll title={entry ? 'Change measurements' : 'Measurements'} footer={<>{error ? <Text look="label" shade="danger" accessibilityLiveRegion="assertive">{error}</Text> : null}<Button size="big" busy={save.isPending} onPress={submit}>Save measurements</Button></>}>
      <Text shade="soft">Fill in what you measured. Leave the rest empty.</Text>
      {parts.map(({ key, label }) => {
        const before = latestOf(all.filter((item) => item !== entry), key);
        return <Field key={key} label={label} unit={unit} value={typed[key]} onChangeText={(text) => { setError(undefined); setTyped((now) => ({ ...now, [key]: text })); }} keyboardType="decimal-pad" hint={before === null ? undefined : `Last time ${formatLength(before, unit)}`} />;
      })}
      <Field label="Note" hint="Optional" value={note} onChangeText={setNote} maxLength={300} />
      {entry ? <Button look="danger" icon="trash-2" busy={remove.isPending} onPress={() => Alert.alert('Delete this entry?', undefined, [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove.mutate() }])}>Delete entry</Button> : null}
    </SheetScroll>
  );
}
