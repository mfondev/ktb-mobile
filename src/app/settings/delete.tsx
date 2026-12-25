import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { useAct, useProfile } from '@/features/data';
import { forget } from '@/lib/keep';
import { workoutStore } from '@/lib/offline/store';
import { deleteMe } from '@/services/users';
import { useLogin } from '@/stores/session';

export default function DeleteAccount() {
  const { username, id } = useProfile();
  const client = useQueryClient();
  const [typed, setTyped] = useState('');
  const remove = useAct(deleteMe, { onDone: () => {
    workoutStore().clear(id);
    forget('me');
    client.clear();
    useLogin.getState().logOut();
  } });
  const sure = typed.trim().toLowerCase().replace(/^@/, '') === username && username !== '';
  return (
    <Screen footer={<Button size="big" look="danger" disabled={!sure} busy={remove.isPending} onPress={() => remove.mutate()}>Delete my account</Button>}>
      <Text look="hero">This cannot be undone</Text>
      <Text>Your workouts, food, weight, measurements, photos and messages are deleted for good. Partners lose their chats with you. Download your data first if you want to keep it.</Text>
      <Field label={`Type ${username} to delete everything`} value={typed} onChangeText={setTyped} autoCapitalize="none" autoCorrect={false} />
    </Screen>
  );
}
