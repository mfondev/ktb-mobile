import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { SheetBody } from '@/components/ui/screen';
import { Stepper } from '@/components/ui/stepper';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/features/data';
import { targetAsk } from '@/features/workouts/asks';
import { leave } from '@/lib/leave';
import type { ExerciseDraft } from '@/services/schemas';
import { loadValue, toKg, weightStep } from '@/lib/shared';

/** Sets, reps and weight of one exercise in a plan. */
export default function TargetSheet() {
  const asked = targetAsk.useAsked();
  const { weight_unit: unit } = useProfile();
  const [draft, setDraft] = useState<ExerciseDraft | null>(asked?.question ?? null);
  if (!asked || !draft) return <Redirect href="/today" />;
  const change = (part: Partial<ExerciseDraft>) => setDraft({ ...draft, ...part });
  const answer = (given: ExerciseDraft | 'remove') => {
    leave();
    asked.answer(given);
  };
  return (
    <SheetBody>
      <Text look="title">{draft.name}</Text>
      <Stepper label="Sets" value={draft.target_sets} min={1} max={20} decimals={0} onChange={(target_sets) => change({ target_sets })} />
      {draft.kind === 'time'
        ? <Stepper label="Seconds" value={draft.target_seconds ?? 30} min={5} max={7200} step={5} decimals={0} onChange={(target_seconds) => change({ target_seconds })} />
        : <Stepper label="Reps" value={draft.target_reps ?? 10} min={1} max={200} decimals={0} onChange={(target_reps) => change({ target_reps })} />}
      {draft.kind === 'reps' ? <Stepper label="Weight" unit={unit} step={weightStep(unit)} value={loadValue(draft.target_weight_kg, unit)} onChange={(value) => change({ target_weight_kg: value ? toKg(value, unit) : null })} /> : null}
      <Field label="Note" hint="Optional" value={draft.note ?? ''} onChangeText={(note) => change({ note: note || null })} maxLength={300} />
      <View style={{ gap: 4 }}>
        <Button size="big" onPress={() => answer(draft)}>Save</Button>
        <Button look="danger" icon="trash-2" onPress={() => answer('remove')}>Remove from workout</Button>
      </View>
    </SheetBody>
  );
}
