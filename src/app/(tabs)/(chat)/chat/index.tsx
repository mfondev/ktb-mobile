import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, IconButton } from '@/components/ui/button';
import { Avatar } from '@/components/ui/photo';
import { Row } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useChats, usePartners, useProfile } from '@/features/data';
import { timeAgo } from '@/lib/shared';
import type { Chat } from '@/services/schemas';
import { useColours } from '@/theme';

function lastWords({ last, other }: Chat, me: string): string {
  if (!last) return 'No messages yet';
  const who = last.sender_id === me ? 'You: ' : '';
  if (last.deleted) return 'Message deleted';
  if (last.kind === 'workout') return `${who || `${other?.name ?? ''} `}sent a workout`.replace('You: ', 'You ');
  if (last.kind === 'photo') return `${who}${last.body || 'Photo'}`;
  return `${who}${last.body ?? ''}`;
}

export default function Chats() {
  const query = useChats();
  const partners = usePartners();
  const { id: me } = useProfile();
  const colours = useColours();
  const waiting = partners.data?.filter((person) => person.status === 'pending' && !person.requested_by_me).length ?? 0;
  return (
    <>
      <Stack.Screen options={{ headerRight: () => <IconButton icon="user-round-plus" label="Partners" onPress={() => router.push('/partners')} /> }} />
      <Screen gap={12} onRefresh={() => void query.refetch()} refreshing={query.isRefetching}>
        <Row title="Partners" about={waiting ? `${waiting} ${waiting === 1 ? 'person wants' : 'people want'} to train with you` : 'Add someone, or change who you train with'} icon="users-round" onPress={() => router.push('/partners')} />
        <Loaded query={query}>
          {(chats) => chats.length ? chats.map((chat, index) => (
            <Row
              key={chat.id} title={chat.other?.name ?? 'Someone who left KTB'} about={lastWords(chat, me)} last={index === chats.length - 1}
              label={`${chat.other?.name ?? 'Someone who left KTB'}. ${chat.unread ? `${chat.unread} unread. ` : ''}${lastWords(chat, me)}`}
              start={chat.other ? <Avatar name={chat.other.name} colour={chat.other.plate_colour} photo={chat.other.avatar_id} size={52} /> : undefined}
              end={<View style={styles.end}>{chat.last_message_at ? <Text look="small" shade="soft">{timeAgo(chat.last_message_at)}</Text> : null}{chat.unread ? <View style={[styles.badge, { backgroundColor: colours.action }]}><Text look="label" maxFontSizeMultiplier={1.2} style={{ color: colours.onAction }}>{chat.unread}</Text></View> : null}</View>}
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: chat.id } })}
            />
          )) : <Empty art="chat" title="No chats yet" action={<Button onPress={() => router.push('/partners')}>Add a partner</Button>}>A chat opens as soon as you and a partner are connected.</Empty>}
        </Loaded>
      </Screen>
    </>
  );
}
const styles = StyleSheet.create({ end: { alignItems: 'flex-end', gap: 4 }, badge: { minWidth: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 } });
