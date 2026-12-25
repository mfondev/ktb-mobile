import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { keys } from '@/features/data';
import { codeOf } from '@/lib/errors';
import { newId } from '@/lib/ids';
import type { PhotoFile } from '@/services/client';
import { follow, say } from '@/services/live';
import { getMessages, markRead, sendMessage } from '@/services/messages';
import { uploadPhoto } from '@/services/photos';

const page = 30;
/** A message that has not arrived yet. It keeps its ID, so sending again never makes two. */
export interface Outgoing {
  id: string;
  text: string;
  photo: PhotoFile | null;
  failed: boolean;
}

/** One chat: its messages, the ones on their way, and whether the other person is typing. */
export function useChat(id: string, me: string) {
  const client = useQueryClient();
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const [typing, setTyping] = useState(false);
  const typedAt = useRef(0);
  const query = useInfiniteQuery({
    queryKey: keys.messages(id),
    queryFn: ({ pageParam }) => getMessages(id, pageParam, page),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.length === page ? last.at(-1)?.created_at : undefined),
  });
  const refresh = useCallback(() => Promise.all([client.invalidateQueries({ queryKey: keys.messages(id) }), client.invalidateQueries({ queryKey: keys.chats })]), [client, id]);
  const read = useCallback(() => {
    // Not being able to say "seen" is no reason to disturb anybody. The next message says it again.
    markRead(id).then(() => client.invalidateQueries({ queryKey: keys.chats })).catch(() => undefined);
  }, [client, id]);
  useEffect(() => {
    read();
    let timer: ReturnType<typeof setTimeout>;
    const stop = follow(`conversation:${id}`, (news) => {
      if (news.event === 'typing' && news.from !== me) {
        setTyping(true);
        clearTimeout(timer);
        timer = setTimeout(() => setTyping(false), 4000);
        return;
      }
      if (news.event === 'changed') {
        setTyping(false);
        read();
      }
      void refresh();
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [id, me, read, refresh]);

  const deliver = async (message: Outgoing) => {
    try {
      if (message.photo) await uploadPhoto(message.photo, { purpose: 'chat', conversation_id: id, message_id: message.id, text: message.text });
      else await sendMessage(id, message.id, message.text);
      await refresh();
      setOutgoing((list) => list.filter((item) => item.id !== message.id));
    } catch (error) {
      if (codeOf(error) === 'not_partners') void refresh();
      setOutgoing((list) => list.map((item) => (item.id === message.id ? { ...item, failed: true } : item)));
    }
  };
  return {
    query, outgoing, typing, refresh,
    messages: (query.data?.pages ?? []).flat(),
    send: (text: string, photo: PhotoFile | null) => {
      const message = { id: newId(), text, photo, failed: false };
      setOutgoing((list) => [...list, message]);
      void deliver(message);
    },
    retry: (message: Outgoing) => {
      setOutgoing((list) => list.map((item) => (item.id === message.id ? { ...item, failed: false } : item)));
      void deliver({ ...message, failed: false });
    },
    drop: (message: Outgoing) => setOutgoing((list) => list.filter((item) => item.id !== message.id)),
    typed: () => {
      if (Date.now() - typedAt.current < 2000) return;
      typedAt.current = Date.now();
      say(`conversation:${id}`, { event: 'typing', from: me });
    },
  };
}
