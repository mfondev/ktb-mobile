import { useQuery } from '@tanstack/react-query';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SplitBar } from '@/components/split-bar';
import { Button, IconButton } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Empty, Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { useAct } from '@/features/data';
import { activeExercises, nextSetOf, resultOf } from '@/features/workouts/target';
import { showSet, useShownSet, type SetPlace } from '@/features/workouts/shown-set';
import { useLive, useSession, useSessionActions } from '@/features/workouts/use-session';
import { feel } from '@/lib/haptics';
import type { SessionView } from '@/services/schemas';
import { answerInvite, getLastTime } from '@/services/sessions';
import { Frame } from './frame';
import { Lobby } from './lobby';
import { partnerState, type Side, sidesOf } from './pair';
import { SetDock } from './set-dock';
import { SetStage, type StageState, StateLine } from './set-stage';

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

/** After the last set. The bar now stands for the whole workout, and the partner's half still fills. */
function AllDone({ view, mine, theirs, state }: { view: SessionView; mine: Side; theirs: Side | null; state: StageState | null }) {
  const all = activeExercises(view).reduce((sum, exercise) => sum + exercise.target_sets, 0);
  const active = new Set(activeExercises(view).map((exercise) => exercise.id));
  const done = (side: Side) => view.results.filter((result) => result.user_id === side.member.id && active.has(result.session_exercise_id)).length;
  const left = theirs ? Math.max(0, all - done(theirs)) : 0;
  const name = theirs?.member.name ?? '';
  return (
    <View style={styles.done}>
      <Text look="hero">Every set is done</Text>
      {state ? <StateLine {...state} /> : <Text shade="soft">{left ? `${name} has ${left} ${left === 1 ? 'set' : 'sets'} to go. Finish now, or stay and cheer.` : 'Finish to see your results, or add another exercise.'}</Text>}
      <SplitBar height={76} left={{ colour: mine.colour, fill: all ? Math.min(1, done(mine) / all) : 0 }} right={theirs ? { colour: theirs.colour, fill: all ? Math.min(1, done(theirs) / all) : 0 } : null} locked={left === 0} label={left ? `You are done. ${name} has ${left} to go.` : 'Everybody is done.'} />
    </View>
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
  const state: StageState | null = !live.online || unsent > 0
    ? { icon: 'cloud-off', text: live.online ? 'Sending your sets…' : `Saved on this phone${unsent ? `, ${unsent} to send` : ''}` }
    : partner === 'away' && view.mode === 'live' ? { icon: 'wifi-off', text: `${name} lost the connection. Carry on.` }
    : partner === 'left' ? { icon: 'log-out', text: `${name} left. Finish on your own.` }
    : partner === 'finished' ? { icon: 'check', text: `${name} has finished. Take your time.` }
    : partner === 'invited' ? { icon: 'clock', text: `${name} has not joined yet` } : null;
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
      {refused > 0 ? <Notice tone="error">{`${refused} ${refused === 1 ? 'set was' : 'sets were'} not accepted, because the workout had changed. Check your numbers.`}</Notice> : null}
      {exercise && place
        ? <SetStage state={state} view={view} mine={mine} theirs={theirs} partner={partner} exercise={exercise} set={place.set} waits={waits} cheer={live.cheer} onCheer={live.online ? live.sendCheer : undefined} lastTime={lastTime.data ?? []} onSet={(set) => showSet(id, { exercise: exercise.id, set })} />
        : <AllDone view={view} mine={mine} theirs={partner === 'left' ? null : theirs} state={state} />}
    </Frame>
  );
}
const styles = StyleSheet.create({ name: { flex: 1, textAlign: 'center' }, done: { gap: 16, paddingTop: 8 } });
