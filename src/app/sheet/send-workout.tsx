import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/photo';
import { Row } from '@/components/ui/row';
import { SheetBody } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useChats } from '@/features/data';
import { newId } from '@/lib/ids';
import { leave } from '@/lib/leave';
import { sendWorkout } from '@/services/messages';

/** Who gets the workout card. */
export default function SendWorkoutSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chats = useChats();
  const send = useAct(async (chat: string) => {
    await sendWorkout(chat, newId(), id);
    return chat;
  }, { refresh: [keys.chats, ['messages']], onDone: (chat) => { leave(); router.push({ pathname: '/chat/[id]', params: { id: chat } }); } });
  return (
    <SheetBody>
      <Text look="title">Send to</Text>
      <Loaded query={chats}>
        {(all) => {
          const open = all.filter((chat) => chat.can_send && chat.other);
          return open.length ? open.map((chat, index) => <Row key={chat.id} title={chat.other?.name ?? ''} about="Sends your sets as a workout card" start={chat.other ? <Avatar name={chat.other.name} colour={chat.other.plate_colour} photo={chat.other.avatar_id} size={44} /> : undefined} onPress={() => { if (!send.isPending) send.mutate(chat.id); }} last={index === open.length - 1} />)
            : <Empty art="together" title="No partners yet" action={<Button onPress={() => { leave(); router.push('/partners'); }}>Add a partner</Button>}>Add a partner first, then send them your workouts.</Empty>;
        }}
      </Loaded>
      <Button look="quiet" onPress={leave}>Cancel</Button>
    </SheetBody>
  );
}
