import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Avatar } from '@/components/ui/photo';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, usePartners, useProfile } from '@/features/data';
import { takePhoto } from '@/features/camera/take-photo';
import { showShortDate } from '@/lib/dates';
import { usernameSchema } from '@/lib/shared';
import { answerRequest, blockPerson, removePartner, requestPartner } from '@/services/partners';
import type { Partner } from '@/services/schemas';

const face = (person: Partner) => <Avatar name={person.name} colour={person.plate_colour} photo={person.avatar_id} size={48} />;

export default function Partners() {
  const query = usePartners();
  const { time_zone: zone } = useProfile();
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string>();
  const [open, setOpen] = useState<string | null>(null);
  const refresh = [keys.partners, keys.chats, keys.dashboard, keys.blocked];
  const ask = useAct((name: string) => requestPartner(name), { refresh, done: 'If that username exists, they get your request', onDone: () => setUsername('') });
  const answer = useAct(({ id, yes }: { id: string; yes: boolean }) => answerRequest(id, yes), { refresh });
  const remove = useAct((id: string) => removePartner(id), { refresh });
  const block = useAct((id: string) => blockPerson(id), { refresh, done: 'Blocked. They cannot reach you any more.' });
  const submit = () => {
    const checked = usernameSchema.safeParse(username.replace(/^@/, ''));
    if (!checked.success) return setError(checked.error.issues[0]?.message);
    ask.mutate(checked.data);
  };
  const more = (person: Partner) => (
    <View style={styles.more}>
      <ButtonRow>
        {person.conversation_id ? <Button icon="message-circle" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: person.conversation_id ?? '' } })}>Chat</Button> : null}
        <Button look="secondary" icon="dumbbell" onPress={() => router.push({ pathname: '/workout/new', params: { mode: 'live' } })}>Train</Button>
      </ButtonRow>
      <Button look="quiet" icon="flag" onPress={() => router.push({ pathname: '/sheet/report', params: { user: person.id, name: person.name } })}>Report</Button>
      <Button look="danger" busy={remove.isPending} onPress={() => Alert.alert(`Remove ${person.name}?`, 'You will not see each other\'s workouts any more. Your old chat stays readable.', [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => remove.mutate(person.id) }])}>Remove partner</Button>
      <Button look="danger" icon="ban" busy={block.isPending} onPress={() => Alert.alert(`Block ${person.name}?`, 'They cannot find, message or invite you. KTB does not tell them.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Block', style: 'destructive', onPress: () => block.mutate(person.id) }])}>Block</Button>
    </View>
  );
  return (
    <Screen onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
      <Section title="Add a partner">
        <Field label="Username" value={username} onChangeText={(text) => { setUsername(text); setError(undefined); }} error={error} autoCapitalize="none" autoCorrect={false} returnKeyType="send" onSubmitEditing={submit} />
        <Button busy={ask.isPending} onPress={submit}>Send request</Button>
        <ButtonRow>
          <Button look="secondary" icon="qr-code" onPress={() => router.push('/invite')}>Your code</Button>
          <Button look="secondary" icon="camera" onPress={() => takePhoto('code', () => undefined)}>Scan a code</Button>
        </ButtonRow>
      </Section>
      <Loaded query={query}>
        {(all) => {
          const asked = all.filter((person) => person.status === 'pending' && !person.requested_by_me);
          const sent = all.filter((person) => person.status === 'pending' && person.requested_by_me);
          const accepted = all.filter((person) => person.status === 'accepted');
          return (
            <>
              {asked.length ? (
                <Section title="Wants to train with you">
                  {asked.map((person) => (
                    <View key={person.id} style={styles.more}>
                      <Row title={person.name} about={`@${person.username}`} start={face(person)} last />
                      <ButtonRow>
                        <Button plate={person.plate_colour} busy={answer.isPending && answer.variables.yes} onPress={() => answer.mutate({ id: person.id, yes: true })}>Accept</Button>
                        <Button look="secondary" busy={answer.isPending && !answer.variables.yes} onPress={() => answer.mutate({ id: person.id, yes: false })}>Decline</Button>
                      </ButtonRow>
                    </View>
                  ))}
                </Section>
              ) : null}
              <Section title="Your partners">
                {accepted.length ? accepted.map((person, index) => (
                  <View key={person.id}>
                    <Row title={person.name} about={`@${person.username}${person.since ? `, partners since ${showShortDate(person.since, zone)}` : ''}`} start={face(person)} hint={open === person.id ? 'Closes the options' : 'Opens the options'} onPress={() => setOpen(open === person.id ? null : person.id)} last={index === accepted.length - 1 || open === person.id} />
                    {open === person.id ? more(person) : null}
                  </View>
                )) : <Empty art="together" title="Nobody yet">Send a request, or let a friend scan your code at the gym.</Empty>}
              </Section>
              {sent.length ? <Section title="You asked">{sent.map((person, index) => <Row key={person.id} title={person.name} about="Waiting for an answer" start={face(person)} end={<Button look="quiet" onPress={() => remove.mutate(person.id)} accessibilityLabel={`Take back the request to ${person.name}`}>Take back</Button>} last={index === sent.length - 1} />)}</Section> : null}
            </>
          );
        }}
      </Loaded>
      <Text look="small" shade="soft">Nobody can browse a list of KTB users. Only people who know your username, link or code can ask.</Text>
    </Screen>
  );
}
const styles = StyleSheet.create({ more: { gap: 8, paddingBottom: 12 } });
