import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { SheetBody } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { noteAsk } from '@/features/workouts/asks';
import { leave } from '@/lib/leave';

export default function NoteSheet() {
  const asked = noteAsk.useAsked();
  const [text, setText] = useState(asked?.question.value ?? '');
  if (!asked) return <Redirect href="/today" />;
  const { title, about, max } = asked.question;
  return (
    <SheetBody>
      <Text look="heading">{title}</Text>
      <Field label="Note" hint={about} value={text} onChangeText={setText} multiline maxLength={max} autoFocus />
      <Button size="big" onPress={() => { leave(); asked.answer(text); }}>Save note</Button>
    </SheetBody>
  );
}
