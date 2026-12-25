import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { Avatar } from '@/components/ui/photo';
import { Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { PhotoChoice } from '@/features/account/photo-choice';
import { keys, useAct, useProfile } from '@/features/data';
import { codeOf, explain } from '@/lib/errors';
import { usernameSchema } from '@/lib/shared';
import type { PhotoFile } from '@/services/client';
import { uploadPhoto } from '@/services/photos';
import type { Profile } from '@/services/schemas';
import { updateMe } from '@/services/users';

export default function ProfileSettings() {
  const me = useProfile();
  return me.id ? <Form key={me.id} me={me} /> : null;
}
function Form({ me }: { me: Profile }) {
  const [name, setName] = useState(me.name);
  const [username, setUsername] = useState(me.username);
  const [goal, setGoal] = useState(me.goal ?? '');
  const [plate, setPlate] = useState(me.plate_colour);
  const [photo, setPhoto] = useState<PhotoFile | null>(null);
  const [errors, setErrors] = useState<{ name?: string; username?: string }>({});
  const save = useAct(async (wanted: string) => {
    await updateMe({ name: name.trim(), username: wanted, goal: goal.trim() || null, plate_colour: plate });
    if (photo) await uploadPhoto(photo, { purpose: 'avatar' });
  }, { refresh: [keys.me, keys.dashboard], done: 'Profile saved', quiet: true, onDone: () => router.back() });
  const submit = () => {
    const checked = usernameSchema.safeParse(username);
    const found = { name: name.trim() ? undefined : 'Enter your name', username: checked.success ? undefined : checked.error.issues[0]?.message };
    setErrors(found);
    if (checked.success && !found.name) save.mutate(checked.data);
  };
  const taken = codeOf(save.error) === 'username_taken';
  return (
    <Screen footer={<Button size="big" busy={save.isPending} onPress={submit}>Save profile</Button>}>
      <View style={styles.photo}>
        {!photo ? <Avatar name={name} colour={plate} photo={me.avatar_id} size={132} /> : null}
        <PhotoChoice name={name} photo={photo} onChange={setPhoto} bare />
      </View>
      <Field label="Name" value={name} onChangeText={setName} error={errors.name} maxLength={60} autoCapitalize="words" />
      <Field label="Username" value={username} onChangeText={(text) => { setUsername(text); if (taken) save.reset(); }} error={errors.username ?? (taken ? explain(save.error) : undefined)} hint="3 to 20 letters, numbers or underscores." autoCapitalize="none" autoCorrect={false} maxLength={20} />
      <Field label="Goal" hint="Optional. Only you see it." value={goal} onChangeText={setGoal} maxLength={200} />
      <Section title="Your plate">
        <Choices label="Your plate" value={plate} onChange={setPlate} options={[{ value: 'red', label: 'Red' }, { value: 'blue', label: 'Blue' }]} />
        <Text look="small" shade="soft">Your side of the split bar. If your partner has the same one, one of you gets the other colour for that workout.</Text>
      </Section>
      {save.error && !taken ? <Text look="label" shade="danger">{explain(save.error)}</Text> : null}
    </Screen>
  );
}
const styles = StyleSheet.create({ photo: { alignItems: 'center', gap: 18 } });
