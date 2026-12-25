import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import { Avatar } from '@/components/ui/photo';
import { Text } from '@/components/ui/text';
import { keys, useAct } from '@/features/data';
import { timeAgo } from '@/lib/shared';
import { answerRequest } from '@/services/partners';
import type { AppNotice } from '@/services/schemas';
import { answerInvite } from '@/services/sessions';
import { readNotices } from '@/services/users';
import { useColours } from '@/theme';

const says: Record<AppNotice['kind'], (notice: AppNotice) => string> = {
  partner_request: () => 'wants to train with you',
  partner_accepted: () => 'is now your partner',
  session_invite: ({ session_name }) => `invited you to ${session_name ?? 'a workout'}`,
  session_joined: ({ session_name }) => `joined ${session_name ?? 'your workout'}`,
  card_done: () => 'did your workout too',
};
const refresh = [keys.dashboard, keys.notices, keys.partners, keys.chats];

/** One thing that a partner did, with an answer when it needs one. */
export function NoticeRow({ notice, last }: { notice: AppNotice; last: boolean }) {
  const { line } = useColours();
  const { actor, kind, session_id: session, conversation_id: chat } = notice;
  const answer = useAct(async (yes: boolean) => {
    if (kind === 'partner_request' && actor) await answerRequest(actor.id, yes);
    else if (session) await answerInvite(session, yes);
    return yes;
  }, {
    refresh,
    onDone: (yes) => {
      if (yes && kind === 'session_invite' && session) router.push({ pathname: '/together/[id]', params: { id: session } });
    },
  });
  const seen = useAct(() => readNotices([notice.id]), { refresh, quiet: true });
  if (!actor) return null;
  const asks = kind === 'partner_request' || kind === 'session_invite';
  const open = () => {
    seen.mutate();
    if (session) router.push({ pathname: '/together/[id]', params: { id: session } });
    else if (chat) router.push({ pathname: '/chat/[id]', params: { id: chat } });
  };
  return (
    <View style={[styles.row, { borderBottomColor: line, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth }]}>
      <View style={styles.top}>
        <Avatar name={actor.name} colour={actor.plate_colour} photo={actor.avatar_id} size={44} />
        <View style={styles.words}>
          <Text><Text look="strong">{actor.name}</Text> {says[kind](notice)}</Text>
          <Text look="small" shade="soft">{timeAgo(notice.created_at)}</Text>
        </View>
      </View>
      {asks ? (
        <ButtonRow>
          <Button plate={actor.plate_colour} busy={answer.isPending && answer.variables} onPress={() => answer.mutate(true)}>{kind === 'session_invite' ? 'Join' : 'Accept'}</Button>
          <Button look="secondary" busy={answer.isPending && !answer.variables} onPress={() => answer.mutate(false)}>{kind === 'session_invite' ? 'Not now' : 'Decline'}</Button>
        </ButtonRow>
      ) : (
        <ButtonRow>
          {session || chat ? <Button look="secondary" onPress={open}>{session ? 'See the workout' : 'Open chat'}</Button> : null}
          <Button look="quiet" onPress={() => seen.mutate()}>Clear</Button>
        </ButtonRow>
      )}
    </View>
  );
}
const styles = StyleSheet.create({ row: { gap: 12, paddingVertical: 14 }, top: { flexDirection: 'row', gap: 12, alignItems: 'center' }, words: { flex: 1 } });
