import { Redirect } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { SheetBody } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { restAsk } from '@/features/workouts/asks';
import { leave } from '@/lib/leave';
import { formatDuration } from '@/lib/shared';

const lengths = [30, 60, 90, 120, 180, 300];
export default function RestSheet() {
  const asked = restAsk.useAsked();
  if (!asked) return <Redirect href="/today" />;
  return (
    <SheetBody>
      <Text look="title">Rest</Text>
      <Text shade="soft">Pick a length to start it now. The next rests use the same length.</Text>
      <Choices label="Rest length" value={asked.question.seconds} onChange={(seconds) => { leave(); asked.answer(seconds); }} options={lengths.map((value) => ({ value, label: formatDuration(value) }))} />
      <Button look="quiet" onPress={leave}>Cancel</Button>
    </SheetBody>
  );
}
