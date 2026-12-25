import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { keys, useProfile } from '@/features/data';
import { feel } from '@/lib/haptics';
import { newId } from '@/lib/ids';
import { dropSent, keepClear, keepSet, listSent, withPending } from '@/lib/offline/outbox';
import { type PendingSet, workoutStore } from '@/lib/offline/store';
import type { SetInput } from '@/lib/shared';
import { follow, say } from '@/services/live';
import type { SessionExercise, SessionView } from '@/services/schemas';
import * as sessions from '@/services/sessions';
import { useOnline } from '@/stores/connection';
import { outboxChanged, sync, useOutbox } from './sync';

export type NewResult = Pick<SetInput, 'set_number' | 'completed_reps' | 'completed_seconds' | 'actual_weight_kg'> & Partial<Pick<SetInput, 'skipped' | 'reason' | 'note'>>;
export interface Cheer {
  id: string;
  from: string;
  text: string;
}
interface Waiting {
  sets: PendingSet[];
  finishing: boolean;
}
const waitingFor = (user: string, session: string, _version: number): Waiting => {
  const store = workoutStore();
  return { sets: store.sets(user, session), finishing: store.finishes(user).some((finish) => finish.session_id === session) };
};

/** Asks for a workout and lets go of the sets that this new copy already holds. */
async function fetchSession(user: string, id: string): Promise<SessionView> {
  const store = workoutStore();
  const sent = listSent(store, user, id);
  const view = await sessions.getSession(id);
  dropSent(store, id, sent);
  store.keepView(user, view);
  outboxChanged();
  return view;
}

/** The workout as this person sees it: what was last fetched, with the sets of this phone on top. */
export function useSession(id: string) {
  const me = useProfile();
  const version = useOutbox((state) => state.version);
  const query = useQuery({
    queryKey: keys.session(id),
    queryFn: () => fetchSession(me.id, id),
    enabled: Boolean(id && me.id),
    initialData: () => (id && me.id ? (workoutStore().view(me.id, id) ?? undefined) : undefined),
    initialDataUpdatedAt: 0,
    staleTime: 1000,
  });
  const waiting = waitingFor(me.id, id, version);
  const view = query.data ? withPending(query.data, me.id, waiting.sets, waiting.finishing) : undefined;
  return { ...query, me, view, unsent: waiting.sets.filter((set) => !set.sent && !set.refused).length, refused: waiting.sets.filter((set) => set.refused).length };
}

/** Follows a workout while it is on the screen: who is connected, and the latest reaction. */
export function useLive(id: string, me: string) {
  const client = useQueryClient();
  const online = useOnline();
  const [here, setHere] = useState<string[]>([]);
  const [cheer, setCheer] = useState<Cheer | null>(null);
  useEffect(() => {
    if (!online) return;
    void client.invalidateQueries({ queryKey: keys.session(id) });
    return follow(`session:${id}`, (news) => {
      if (news.event === 'here') setHere(news.here ?? []);
      else if (news.event === 'cheer' && news.from !== me) {
        feel.partner();
        setCheer({ id: newId(), from: news.from ?? '', text: news.text ?? '' });
      } else if (news.event === 'changed') void client.invalidateQueries({ queryKey: keys.session(id) });
    });
  }, [client, id, me, online]);
  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(() => setCheer(null), 2600);
    return () => clearTimeout(timer);
  }, [cheer]);
  return { online, here: online ? here : [], cheer, sendCheer: (text: string) => say(`session:${id}`, { event: 'cheer', from: me, text }) };
}

/** What someone can do during a workout. Sets are on the disk before anything else happens. */
export function useSessionActions(id: string) {
  const client = useQueryClient();
  const { id: me } = useProfile();
  const change = (update: (view: SessionView) => SessionView) => client.setQueryData<SessionView>(keys.session(id), (view) => {
    if (!view) return view;
    const next = update(view);
    workoutStore().keepView(me, next);
    return next;
  });
  const send = () => void sync(client, me);
  return {
    save: (exercise: SessionExercise, result: NewResult) => {
      keepSet(workoutStore(), me, id, {
        client_id: newId(), session_exercise_id: exercise.id, target_reps: exercise.target_reps, target_seconds: exercise.target_seconds, target_weight_kg: exercise.target_weight_kg,
        skipped: false, reason: null, note: null, recorded_at: new Date().toISOString(), ...result,
      });
      outboxChanged();
      send();
    },
    clear: (exercise: string, set: number) => {
      keepClear(workoutStore(), me, id, exercise, set);
      outboxChanged();
      send();
    },
    /** The timer runs from a moment in time, so it stays right while the app is closed. Offline it runs on this phone only. */
    rest: (seconds: number | null) => {
      change((view) => ({ ...view, rest_seconds: seconds ?? view.rest_seconds, rest_ends_at: seconds === null ? null : new Date(Date.now() + seconds * 1000).toISOString() }));
      const told = seconds === null ? sessions.stopRest(id) : sessions.startRest(id, seconds);
      told.catch(() => undefined);
    },
    finish: () => {
      workoutStore().putFinish({ session_id: id, user_id: me, sent: false });
      outboxChanged();
      send();
    },
  };
}
