import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Avatar, Photo } from '@/components/ui/photo';
import { useHeaderHeight } from '@/components/ui/screen';
import { Empty, Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { takePhoto } from '@/features/camera/take-photo';
import { type Outgoing, useChat } from '@/features/chat/use-chat';
import { WorkoutCard } from '@/features/chat/workout-card';
import { keys, useAct, useChats, useProfile } from '@/features/data';
import { showDate, showTime } from '@/lib/dates';
import { choosePhoto } from '@/lib/photos';
import { dayIn } from '@/lib/shared';
import type { PhotoFile } from '@/services/client';
import { deleteMessage } from '@/services/messages';
import { previewOf } from '@/services/photos';
import type { ChatMessage, Person } from '@/services/schemas';
import { fonts, useColours } from '@/theme';

type Item = { type: 'day'; key: string; day: string } | { type: 'message'; key: string; message: ChatMessage } | { type: 'outgoing'; key: string; message: Outgoing };

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chats = useChats();
  const chat = chats.data?.find((item) => item.id === id);
  const other = chat?.other;
  if (!chat || !other) return <View style={styles.missing}>{chats.data ? <Empty art="chat" title="This chat is not here" action={<Button onPress={() => router.replace('/chat')}>All chats</Button>}>It may have been removed.</Empty> : <Loaded query={chats} skeleton={<Skeleton rows={6} />}>{() => null}</Loaded>}</View>;
  return (
    <>
      <Stack.Screen options={{ title: other.name, headerRight: () => <Pressable accessibilityRole="button" accessibilityLabel={`${other.name}, partner options`} hitSlop={8} onPress={() => router.push('/partners')} style={styles.avatar}><Avatar name={other.name} colour={other.plate_colour} photo={other.avatar_id} size={34} /></Pressable> }} />
      <Conversation id={id} other={other} canSend={chat.can_send} seenAt={chat.other_last_read_at} />
    </>
  );
}

function Conversation({ id, other, canSend, seenAt }: { id: string; other: Person; canSend: boolean; seenAt: string | null }) {
  const me = useProfile();
  const colours = useColours();
  const insets = useSafeAreaInsets();
  // Only on iPhone does the list go on behind the header.
  const headerHeight = useHeaderHeight();
  const header = Platform.OS === 'ios' ? headerHeight : 0;
  const chat = useChat(id, me.id);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<PhotoFile | null>(null);
  const remove = useAct((message: string) => deleteMessage(message), { refresh: [keys.messages(id), keys.chats] });
  const { messages, outgoing } = chat;
  const items = useMemo<Item[]>(() => {
    const list: Item[] = [];
    let day = '';
    for (const message of messages.toReversed()) {
      const on = dayIn(message.created_at, me.time_zone);
      if (on !== day) list.push({ type: 'day', key: on, day: (day = on) });
      list.push({ type: 'message', key: message.id, message });
    }
    const arrived = new Set(messages.map((message) => message.id));
    return [...list, ...outgoing.filter((message) => !arrived.has(message.id)).map((message) => ({ type: 'outgoing' as const, key: message.id, message }))];
  }, [me.time_zone, messages, outgoing]);
  const lastMine = messages.find((message) => message.sender_id === me.id && !message.deleted_at);

  const options = (message: ChatMessage) => {
    if (message.deleted_at) return;
    if (message.sender_id === me.id) Alert.alert('Delete this message?', `${other.name} will not see it any more.`, [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(message.id) }]);
    else Alert.alert(`Message from ${other.name}`, undefined, [{ text: 'Close', style: 'cancel' }, { text: 'Report', style: 'destructive', onPress: () => router.push({ pathname: '/sheet/report', params: { user: other.id, name: other.name, message: message.id } }) }]);
  };
  const send = () => {
    const words = text.trim();
    if (!words && !photo) return;
    chat.send(words, photo);
    setText('');
    setPhoto(null);
  };
  const attach = () => Alert.alert('Send a photo', undefined, [{ text: 'Take photo', onPress: () => takePhoto('chat', setPhoto) }, { text: 'Choose photo', onPress: () => void choosePhoto().then((chosen) => chosen && setPhoto(chosen)) }, { text: 'Cancel', style: 'cancel' }]);
  const bubble = (mine: boolean) => [styles.bubble, mine ? { backgroundColor: colours.iron, borderBottomRightRadius: 6 } : { backgroundColor: colours.sunken, borderBottomLeftRadius: 6 }];

  const draw = (item: Item) => {
    if (item.type === 'day') return <Text look="small" shade="soft" style={styles.day}>{showDate(`${item.day}T12:00:00Z`, 'UTC')}</Text>;
    if (item.type === 'outgoing') {
      const { message } = item;
      return (
        <View style={[styles.line, styles.mine]}>
          <View style={bubble(true)}>
            {message.photo ? <Image source={previewOf(message.photo)} style={styles.photo} contentFit="cover" accessibilityLabel="Your photo" /> : null}
            {message.text ? <Text style={{ color: colours.onIron }}>{message.text}</Text> : null}
          </View>
          {message.failed ? <View style={styles.failed}><Text look="small" shade="danger">Not sent</Text><Pressable accessibilityRole="button" hitSlop={12} onPress={() => chat.retry(message)}><Text look="label" style={styles.under}>Try again</Text></Pressable><Pressable accessibilityRole="button" hitSlop={12} onPress={() => chat.drop(message)}><Text look="label" style={styles.under}>Remove</Text></Pressable></View> : <Text look="small" shade="soft">Sending…</Text>}
        </View>
      );
    }
    const { message } = item;
    const mine = message.sender_id === me.id;
    const time = showTime(message.created_at, me.time_zone);
    const status = mine && message.id === lastMine?.id ? (seenAt && seenAt >= message.created_at ? ', seen' : ', sent') : '';
    const { attachment } = message;
    return (
      <View style={[styles.line, mine ? styles.mine : styles.theirs]}>
        <Pressable accessible={message.kind !== 'workout'} accessibilityLabel={`${mine ? 'You' : other.name}, ${time}${status}. ${message.deleted_at ? 'Deleted message' : (message.body ?? 'Photo')}`} accessibilityHint={message.deleted_at ? undefined : mine ? 'Hold to delete' : 'Hold to report'} delayLongPress={350} onLongPress={() => options(message)}>
          {message.deleted_at ? <View style={[styles.bubble, styles.gone, { borderColor: colours.edge }]}><Text shade="soft">Message deleted</Text></View>
            : attachment?.kind === 'workout' ? <WorkoutCard message={message} me={me} other={other} />
            : (
              <View style={bubble(mine)}>
                {attachment?.photo_id ? <Photo id={attachment.photo_id} alt={`Photo from ${mine ? 'you' : other.name}`} style={[styles.photo, attachment.width && attachment.height ? { aspectRatio: Math.min(1.6, Math.max(0.7, attachment.width / attachment.height)) } : null]} /> : null}
                {message.body ? <Text style={{ color: mine ? colours.onIron : colours.ink }}>{message.body}</Text> : null}
              </View>
            )}
        </Pressable>
        <Text look="small" shade="soft">{time}{status}</Text>
      </View>
    );
  };
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight - header} style={[styles.fill, { backgroundColor: colours.chalk }]}>
      <FlashList
        data={items}
        keyExtractor={(item) => item.key}
        getItemType={(item) => (item.type === 'message' ? item.message.kind : item.type)}
        renderItem={({ item }) => draw(item)}
        maintainVisibleContentPosition={{ startRenderingFromBottom: true, autoscrollToBottomThreshold: 0.3, animateAutoScrollToBottom: true }}
        onStartReached={() => { if (chat.query.hasNextPage && !chat.query.isFetchingNextPage) void chat.query.fetchNextPage(); }}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: header + 12, paddingHorizontal: 16, paddingBottom: 12 }}
        ListEmptyComponent={<Loaded query={chat.query} skeleton={<Skeleton rows={6} />}>{() => <Empty art="chat" title={`Say hello to ${other.name}`}>Plan the next workout, or send one that you have done.</Empty>}</Loaded>}
        ListFooterComponent={chat.typing ? <Text shade="soft" accessibilityLiveRegion="polite" style={styles.typing}>{other.name} is typing…</Text> : null}
      />
      {canSend ? (
        <View style={[styles.bar, { borderTopColor: colours.line, backgroundColor: colours.surface, paddingBottom: Math.max(insets.bottom, 10) }]}>
          {photo ? <View style={styles.attached}><Image source={previewOf(photo)} style={styles.thumb} accessibilityLabel="The photo you are about to send" /><Text shade="soft" style={styles.fill}>Goes with your message</Text><IconButton icon="x" label="Remove photo" onPress={() => setPhoto(null)} /></View> : null}
          <View style={styles.write}>
            <IconButton icon="camera" label="Send a photo" onPress={attach} />
            <TextInput value={text} onChangeText={(value) => { setText(value); chat.typed(); }} accessibilityLabel="Message" placeholder="Message" placeholderTextColor={colours.soft} multiline maxLength={2000} maxFontSizeMultiplier={1.6} style={[styles.input, { color: colours.ink, borderColor: colours.edge, backgroundColor: colours.chalk }]} />
            <IconButton icon="send-horizontal" label="Send" fill={text.trim() || photo ? colours.action : colours.sunken} colour={text.trim() || photo ? colours.onAction : colours.soft} disabled={!text.trim() && !photo} onPress={send} />
          </View>
        </View>
      ) : <View style={[styles.closed, { paddingBottom: Math.max(insets.bottom, 16) }]}><Notice>{`You and ${other.name} are not partners any more, so you can only read this chat.`}</Notice></View>}
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1 },
  missing: { flex: 1, padding: 24, justifyContent: 'center' },
  avatar: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  day: { textAlign: 'center', paddingVertical: 14 },
  line: { gap: 3, paddingVertical: 5, maxWidth: '86%' },
  mine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  theirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, gap: 8 },
  gone: { borderWidth: 1, borderStyle: 'dashed' },
  photo: { width: 220, aspectRatio: 4 / 3, borderRadius: 12 },
  failed: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  under: { textDecorationLine: 'underline' },
  typing: { paddingVertical: 10 },
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, paddingHorizontal: 10, gap: 8 },
  attached: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 6 },
  thumb: { width: 56, height: 56, borderRadius: 10 },
  write: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  input: { flex: 1, minHeight: 48, maxHeight: 140, borderWidth: 1.5, borderRadius: 24, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontFamily: fonts.regular, fontSize: 17 },
  closed: { paddingHorizontal: 20, paddingTop: 12 },
});
