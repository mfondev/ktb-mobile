import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Button, ButtonRow } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Notice } from '@/components/ui/notice';
import { SheetBody } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { dialAsk, type DialAnswer } from '@/features/workouts/asks';
import { Dial } from '@/features/workouts/dial';
import { leave } from '@/lib/leave';
import { formatDuration, type SetReason, setReasonLabels, setReasons } from '@/lib/shared';

/** "Did less or more": how many it really were, and why, for whoever wants to say. */
export default function DialSheet() {
  const asked = dialAsk.useAsked();
  const [done, setDone] = useState(asked?.question.value ?? 0);
  const [reason, setReason] = useState<SetReason | null>(asked?.question.reason ?? null);
  if (!asked) return <Redirect href="/today" />;
  const { exercise, set, kind, target, colour, note } = asked.question;
  const time = kind === 'time';
  const less = done < target;
  const answer = (given: DialAnswer) => {
    leave();
    asked.answer(given);
  };
  const shown = time ? formatDuration(done) : String(done);
  const goal = time ? formatDuration(target) : String(target);
  return (
    <SheetBody>
      <Text look="heading">{exercise}, set {set}</Text>
      <Dial value={done} onChange={setDone} colour={colour} step={time ? 5 : 1} max={time ? Math.max(600, target * 2) : Math.max(60, target * 2)} shown={shown} under={`of ${goal}`} />
      {less ? <Choices label="Why? You can leave this out." value={reason ?? undefined} onChange={(value) => setReason(value === reason ? null : value)} options={setReasons.map((value) => ({ value, label: setReasonLabels[value] }))} /> : null}
      {less && reason === 'pain' ? <Notice>If it hurts, it is fine to stop this exercise.</Notice> : null}
      <Button size="big" plate={colour} onPress={() => answer({ done, reason: less ? reason : null, note, stop: false })}>{less ? `Save ${shown} of ${goal}` : done > target ? `Save ${shown}, ${time ? formatDuration(done - target) : done - target} more` : `Save ${shown}`}</Button>
      {less && reason === 'pain' ? <Button look="secondary" onPress={() => answer({ done, reason, note, stop: true })}>Stop this exercise</Button> : (
        <ButtonRow even><Button look="quiet" onPress={() => answer('skip')}>Skip this set</Button><Button look="quiet" onPress={leave}>Cancel</Button></ButtonRow>
      )}
    </SheetBody>
  );
}
