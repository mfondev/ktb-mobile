import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button } from '@/components/ui/button';
import { Avatar, Photo } from '@/components/ui/photo';
import { Row } from '@/components/ui/row';
import { SheetBody } from '@/components/ui/screen';
import { Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { keys, useAct, useBodyPhotos, useChats, useProfile } from '@/features/data';
import { usePrivateScreen } from '@/features/progress/private';
import { showDate } from '@/lib/dates';
import { newId } from '@/lib/ids';
import { leave } from '@/lib/leave';
import { photoFile, uploadPhoto } from '@/services/photos';
import type { Chat } from '@/services/schemas';

/** A body photo is never shared in one tap. First comes who, then exactly who will see what. */
export default function SharePhotoSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { time_zone: zone } = useProfile();
  const photos = useBodyPhotos();
  const chats = useChats();
  const [chosen, setChosen] = useState<Chat | null>(null);
  usePrivateScreen();
  const photo = photos.data?.find((item) => item.id === id);
  const send = useAct(async (chat: string) => {
    if (photo) await uploadPhoto(photoFile(photo.photo_id, photo.width, photo.height), { purpose: 'chat', conversation_id: chat, message_id: newId(), text: '' });
  }, { refresh: [keys.chats, ['messages']], done: 'Photo sent', onDone: leave });
  if (photos.data && !photo) return <Redirect href="/progress/photos" />;
  if (!photo) return null;
  const name = chosen?.other?.name;
  if (chosen && name) return (
    <SheetBody>
      <Text look="title">Send this photo to {name}?</Text>
      <Photo id={photo.photo_id} secret alt="The photo you are about to send" fit="contain" style={styles.photo} />
      <Text><Text look="strong">{name}</Text> will see this {photo.pose} photo from {showDate(photo.taken_at, zone)} and could save it. Nobody else will.</Text>
      <Button size="big" busy={send.isPending} onPress={() => send.mutate(chosen.id)}>{`Send to ${name}`}</Button>
      <Button look="quiet" onPress={() => setChosen(null)}>Choose someone else</Button>
    </SheetBody>
  );
  return (
    <SheetBody>
      <Text look="title">Who should see it?</Text>
      <Loaded query={chats}>
        {(all) => {
          const open = all.filter((chat) => chat.can_send && chat.other);
          return open.length ? open.map((chat, index) => <Row key={chat.id} title={chat.other?.name ?? ''} about="You confirm on the next step" start={chat.other ? <Avatar name={chat.other.name} colour={chat.other.plate_colour} photo={chat.other.avatar_id} size={44} /> : undefined} onPress={() => setChosen(chat)} last={index === open.length - 1} />) : <Text shade="soft">You have no partners to share with. The photo stays with you.</Text>;
        }}
      </Loaded>
      <Button look="quiet" onPress={leave}>Keep it to myself</Button>
    </SheetBody>
  );
}
const styles = StyleSheet.create({ photo: { width: '100%', height: 220 } });
