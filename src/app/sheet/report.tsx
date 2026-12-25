import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { SwitchRow } from '@/components/ui/row';
import { SheetScroll } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { keys, useAct } from '@/features/data';
import { leave } from '@/lib/leave';
import { type ReportReason, reportReasons } from '@/lib/shared';
import { blockPerson, reportPerson } from '@/services/partners';

const labels: Record<ReportReason, string> = { harassment: 'Rude or threatening', sexual: 'Sexual content', spam: 'Spam', self_harm: 'Someone may be in danger', other: 'Something else' };
export default function ReportSheet() {
  const { user, name = 'this person', message } = useLocalSearchParams<{ user?: string; name?: string; message?: string }>();
  const [reason, setReason] = useState<ReportReason>();
  const [details, setDetails] = useState('');
  const [block, setBlock] = useState(false);
  const send = useAct(async () => {
    if (!user || !reason) return;
    await reportPerson({ user_id: user, reason, details: details.trim() || null, message_id: message ?? null });
    if (block) await blockPerson(user);
  }, { refresh: [keys.partners, keys.chats, keys.blocked, keys.dashboard], done: 'Report sent', onDone: leave });
  if (!user) return <Redirect href="/partners" />;
  return (
    <SheetScroll title={`Report ${name}`} footer={<Button size="big" disabled={!reason} busy={send.isPending} onPress={() => send.mutate()}>Send report</Button>}>
      <Text shade="soft">KTB does not tell {name} about this.{message ? ' The message goes with your report.' : ''}</Text>
      <Choices label="What is wrong?" value={reason} onChange={setReason} options={reportReasons.map((value) => ({ value, label: labels[value] }))} />
      {reason === 'self_harm' ? <Text>If someone is in danger now, call your local emergency number first.</Text> : null}
      <Field label="What happened?" hint="Optional" value={details} onChangeText={setDetails} multiline maxLength={1000} />
      <SwitchRow title={`Block ${name} too`} about="They cannot reach you any more" value={block} onChange={setBlock} last />
    </SheetScroll>
  );
}
