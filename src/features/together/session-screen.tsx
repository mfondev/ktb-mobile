import { useQuery } from '@tanstack/react-query';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, IconButton } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Empty, Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useAct } from '@/features/data';
import { nextSetOf, resultOf } from '@/features/workouts/target';
import { showSet, useShownSet, type SetPlace } from '@/features/workouts/shown-set';
import { useLive, useSession, useSessionActions } from '@/features/workouts/use-session';
import { feel } from '@/lib/haptics';
import type { SessionView } from '@/services/schemas';
import { answerInvite, getLastTime } from '@/services/sessions';
import { Frame } from './frame';
import { Lobby } from './lobby';
import { partnerState, sidesOf } from './pair';
import { SetDock } from './set-dock';
import { SetStage } from './set-stage';

/** One workout, alone or with a partner. */
export function SessionScreen({ id }: { id: string }) {
  useKeepAwake();
  const session = useSession(id);
  const { view, me } = session;
  const mine = view?.members.find((member) => member.id === me.id);
  if (view && (mine?.finished_at || view.status === 'finished')) return <Redirect href={{ pathname: '/together/summary/[id]', params: { id } }} />;
  if (!view || !mine) return <Frame><Loaded query={{ ...session, data: undefined } as typeof session} skeleton={<Skeleton block={200} />}>{() => null}</Loaded></Frame>;
  if (view.my_state === 'left') return <Frame><Empty art="bar" title="You left this workout" action={<Button onPress={() => router.replace('/today')}>Back to Today</Button>}>Your finished sets are kept in your history.</Empty></Frame>;
  if (view.my_state === 'invited') return <Invitation view={view} />;
  return <Workout view={view} unsent={session.unsent} refused={session.refused} me={me.id} />;
}

function Invitation({ view }: { view: SessionView }) {
  const answer = useAct((yes: boolean) => answerInvite(view.id, yes), { refresh: [['session', view.id], ['dashboard']], onDone: () => undefined });
  const from = view.members.find((member) => member.state === 'joined');
  return (
    <Frame>
      <Empty art="together" title={`${from?.name ?? 'Your partner'} wants to lift with you`}>{`${view.name}, ${view.exercises.length} exercises.`}</Empty>
      <Button size="done" plate="red" busy={answer.isPending} onPress={() => answer.mutate(true)}>Join</Button>
      <Button look="quiet" onPress={() => answer.mutate(false, { onSuccess: () => router.replace('/today') })}>Not now</Button>
    </Frame>
  );
}

function Workout({ view, unsent, refused, me }: { view: SessionView; unsent: number; refused: number; me: string }) {
  const { id } = view;
  const live = useLive(id, me);
  const actions = useSessionActions(id);
  const { mine, theirs } = sidesOf(view, me);
  const partner = partnerState(view, theirs, live.here);
  const lastTime = useQuery({ queryKey: ['last-time', id], queryFn: () => getLastTime(id), staleTime: Infinity });
  const chosen = useShownSet((state) => (state.session === id ? state.place : null));
  /** The set that was just done. It stays on the screen until the partner is through as well. */
  const [settling, setSettling] = useState<SetPlace | null>(null);

  const next = nextSetOf(view, me);
  const place = chosen ?? settling ?? (next ? { exercise: next.exercise.id, set: next.set } : null);
  const exercise = view.exercises.find((item) => item.id === place?.exercise && !item.removed_at);
  const waits = Boolean(settling && theirs && view.mode === 'live' && partner === 'here' && !resultOf(view, theirs.member.id, settling.exercise, settling.set));

  // Once nobody is left to wait for, the rest starts and the next set comes up.
  const hasNext = next !== null;
  const { rest } = actions;
  const restSeconds = view.rest_seconds;
  const latestRest = useRef(() => undefined as void);
  useEffect(() => {
    latestRest.current = () => rest(restSeconds);
  });
  useEffect(() => {
    if (!settling || waits) return;
    if (theirs) feel.heavy();
    if (hasNext) latestRest.current();
    const timer = setTimeout(() => setSettling(null), theirs ? 1700 : 850);
    return () => clearTimeout(timer);
    // The partner's side is only read, so a change of it alone must not start the rest again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settling, waits]);

  // A soft knock when the partner finishes a set.
  const theirSets = theirs ? view.results.filter((result) => result.user_id === theirs.member.id).length : 0;
  const before = useRef(theirSets);
  useEffect(() => {
    if (theirSets > before.current) feel.partner();
    before.current = theirSets;
  }, [theirSets]);

  if (!mine) return null;
  if (view.status === 'waiting') return <Lobby view={view} mine={mine} theirs={theirs} partner={partner} online={live.online} />;

  const name = theirs?.member.name ?? '';
  const state = !live.online || unsent > 0
    ? <Notice tone="offline" quiet>{live.online ? 'Sending your sets…' : `Saved on this phone. ${unsent ? `${unsent} ${unsent === 1 ? 'set goes' : 'sets go'} out when you are back online.` : 'You can carry on without a connection.'}`}</Notice>
    : partner === 'away' && view.mode === 'live' ? <Notice tone="offline" quiet>{`${name} lost the connection. Carry on, their sets appear when they are back.`}</Notice>
    : partner === 'left' ? <Notice quiet>{`${name} left. You can finish on your own.`}</Notice>
    : partner === 'finished' ? <Notice quiet>{`${name} has finished. Take your time.`}</Notice>
    : partner === 'invited' ? <Notice quiet>{`${name} has not joined yet. They can still come in.`}</Notice> : null;
  const header = (
    <>
      <Text look="label" numberOfLines={1} style={styles.name} maxFontSizeMultiplier={1.4}>{view.name}</Text>
      <IconButton icon="list" label="The whole workout" onPress={() => router.push({ pathname: '/sheet/plan', params: { id } })} />
    </>
  );
  return (
    <Frame
      header={header}
      footer={
        <SetDock
          view={view} mine={mine} theirs={theirs} partner={partner} exercise={exercise ?? null} set={place?.set ?? 1} waits={waits} lastTime={lastTime.data ?? []} actions={actions}
          onDone={(done) => { showSet(id, null); setSettling(done); }}
          onNext={() => { showSet(id, null); setSettling(null); }}
        />
      }>
      {state}
      {refused > 0 ? <Notice tone="error">{`${refused} ${refused === 1 ? 'set was' : 'sets were'} not accepted, because the workout had changed. Check your numbers.`}</Notice> : null}
      {exercise && place
        ? <SetStage view={view} mine={mine} theirs={theirs} partner={partner} exercise={exercise} set={place.set} waits={waits} cheer={live.cheer} onCheer={live.online ? live.sendCheer : undefined} lastTime={lastTime.data ?? []} onSet={(set) => showSet(id, { exercise: exercise.id, set })} />
        : <Empty art={theirs ? 'together' : 'bar'} title="Every set is done">{partner === 'here' && theirs && nextSetOf(view, theirs.member.id) ? `${name} is still going. You can finish now and watch their sets come in.` : 'Finish to see your results, or add another exercise.'}</Empty>}
    </Frame>
  );
}
const styles = StyleSheet.create({ name: { flex: 1, textAlign: 'center' } });
