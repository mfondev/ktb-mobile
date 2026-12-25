import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Notice, SampleTag } from '@/components/ui/notice';
import { SheetBody } from '@/components/ui/screen';
import { Stepper } from '@/components/ui/stepper';
import { Text } from '@/components/ui/text';
import { keys, useAct, useProfile, useWeights } from '@/features/data';
import { takePhoto } from '@/features/camera/take-photo';
import { explain } from '@/lib/errors';
import { leave } from '@/lib/leave';
import { fromKg, toKg } from '@/lib/shared';
import type { PhotoFile } from '@/services/client';
import { addWeight, changeWeight, removeWeight, scanScale } from '@/services/progress';
import type { WeightEntry } from '@/services/schemas';

/** Types a weight, or reads it from a photo of the scale. The number is always checked by the person first. */
export default function WeightSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data } = useWeights();
  const entry = id ? data?.find((item) => item.id === id) : undefined;
  const last = [...(data ?? [])].sort((a, b) => b.measured_at.localeCompare(a.measured_at))[0];
  // The form starts from the last weight, so it has to know it first.
  return <WeightForm key={(entry ?? last)?.id ?? 'new'} entry={entry} startKg={entry?.weight_kg ?? last?.weight_kg ?? 70} />;
}

function WeightForm({ entry, startKg }: { entry?: WeightEntry; startKg: number }) {
  const { weight_unit: unit } = useProfile();
  const first = Math.round(fromKg(startKg, unit) * 10) / 10;
  const [value, setValue] = useState(first);
  const [note, setNote] = useState(entry?.note ?? '');
  const [photo, setPhoto] = useState(false);
  const refresh = [keys.weights, keys.dashboard];
  const scan = useAct((file: PhotoFile) => scanScale(file), { quiet: true, onDone: ({ reading }) => {
    if (reading.value === null) return;
    // The scale can show other units than the person uses.
    setValue(Math.round(fromKg(toKg(reading.value, reading.unit ?? unit), unit) * 10) / 10);
    setPhoto(true);
  } });
  const save = useAct(() => {
    // An entry that keeps its number keeps its exact stored value too, whatever unit is shown.
    const weight_kg = entry && value === first ? entry.weight_kg : toKg(value, unit);
    const body = { weight_kg, note: note.trim() || null };
    return entry ? changeWeight(entry.id, { ...body, measured_at: entry.measured_at }) : addWeight({ ...body, source: photo ? 'scale_photo' : 'typed', measured_at: new Date().toISOString() });
  }, { refresh, done: 'Weight saved', onDone: leave });
  const remove = useAct(() => removeWeight(entry?.id ?? ''), { refresh, done: 'Entry deleted', onDone: leave });
  const unread = scan.data && scan.data.reading.value === null;
  return (
    <SheetBody>
      <Text look="title">{entry ? 'Change weight' : 'Your weight'}</Text>
      {photo ? <SampleTag>Sample reading</SampleTag> : null}
      <Stepper large hideLabel label="Weight" unit={unit} step={0.1} decimals={1} min={20} max={unit === 'kg' ? 400 : 900} value={value} onChange={setValue} />
      {photo ? <Notice>Check this number against your scale before you save it.</Notice> : null}
      {scan.error ? <Notice tone="error">{explain(scan.error)}</Notice> : unread ? <Notice tone="error">We could not read a number. Type it in, or try a closer photo.</Notice> : null}
      {entry ? null : <Button look="secondary" icon="camera" busy={scan.isPending} onPress={() => takePhoto('scale', (file) => scan.mutate(file))}>Photograph the scale</Button>}
      <Field label="Note" hint="Optional" value={note} onChangeText={setNote} maxLength={300} placeholder="Before breakfast" />
      <Button size="big" busy={save.isPending} onPress={() => save.mutate()}>Save weight</Button>
      {entry ? <Button look="danger" icon="trash-2" busy={remove.isPending} onPress={() => Alert.alert('Delete this entry?', undefined, [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove.mutate() }])}>Delete entry</Button> : null}
    </SheetBody>
  );
}
