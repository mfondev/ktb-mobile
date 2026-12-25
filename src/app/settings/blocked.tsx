import { Button } from '@/components/ui/button';
import { Row } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { keys, useAct, useBlocked } from '@/features/data';
import { unblockPerson } from '@/services/partners';

export default function Blocked() {
  const query = useBlocked();
  const unblock = useAct((id: string) => unblockPerson(id), { refresh: [keys.blocked, keys.partners, keys.chats], done: 'Unblocked. You are not partners until one of you asks again.' });
  return (
    <Screen>
      <Loaded query={query}>
        {(people) => people.length ? people.map((person, index) => <Row key={person.id} title={person.name} about={`@${person.username}`} last={index === people.length - 1} end={<Button look="secondary" busy={unblock.isPending && unblock.variables === person.id} onPress={() => unblock.mutate(person.id)} accessibilityLabel={`Unblock ${person.name}`}>Unblock</Button>} />) : <Empty title="You have blocked nobody">You can block someone from Partners.</Empty>}
      </Loaded>
    </Screen>
  );
}
