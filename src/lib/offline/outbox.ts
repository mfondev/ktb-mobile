import { codeOf } from '@/lib/errors';
import { newId } from '@/lib/ids';
import { type SetInput, setStatus } from '@/lib/shared';
import type { SessionView, SetResult } from '@/services/schemas';
import type { PendingSet, WorkoutStore } from './store';

/** How the outbox reaches the server. Replaced in tests. */
export interface SetServer {
  save(input: SetInput): Promise<unknown>;
  clear(set: PendingSet): Promise<unknown>;
  finish(sessionId: string): Promise<unknown>;
}

const setKey = (user: string, exercise: string, set: number) => `${user}:${exercise}:${set}`;

/** Two quick taps can share a millisecond, and the server keeps only the later one. */
function laterThan(store: WorkoutStore, user: string, key: string, time: string): string {
  const before = store.sets(user).find((set) => set.key === key);
  return before && before.recorded_at >= time ? new Date(Date.parse(before.recorded_at) + 1).toISOString() : time;
}

/** Keep a set on the phone. This finishes before anything is sent. */
export function keepSet(store: WorkoutStore, user: string, session: string, input: SetInput): void {
  const key = setKey(user, input.session_exercise_id, input.set_number);
  const recorded_at = laterThan(store, user, key, input.recorded_at);
  store.putSet({ key, user_id: user, session_id: session, input: { ...input, recorded_at }, session_exercise_id: input.session_exercise_id, set_number: input.set_number, recorded_at, client_id: input.client_id, refused: null, sent: false });
}

/** Keep the removal of a set on the phone. */
export function keepClear(store: WorkoutStore, user: string, session: string, exercise: string, set: number): void {
  const key = setKey(user, exercise, set);
  store.putSet({ key, user_id: user, session_id: session, input: null, session_exercise_id: exercise, set_number: set, recorded_at: laterThan(store, user, key, new Date().toISOString()), client_id: newId(), refused: null, sent: false });
}

/** Codes that sending again can never fix. */
const finalRefusals = new Set(['not_found', 'invalid', 'invalid_result']);

const busy = new Map<string, Promise<string[]>>();
/** Sends what waits on this phone. A second call while one runs waits for it, so nothing is sent twice at once. */
export function flush(store: WorkoutStore, user: string, server: SetServer): Promise<string[]> {
  const next = (busy.get(user) ?? Promise.resolve([])).catch(() => []).then(() => sendWaiting(store, user, server));
  busy.set(user, next);
  return next;
}

/**
 * Send everything that waits, oldest first. Sending is safe to repeat.
 * Stops at the first network failure and leaves the rest for later.
 * @returns the sessions that changed on the server
 */
async function sendWaiting(store: WorkoutStore, user: string, server: SetServer): Promise<string[]> {
  const changed = new Set<string>();
  for (const set of store.sets(user).filter((item) => !item.refused && !item.sent)) {
    try {
      if (set.input) await server.save(set.input);
      else await server.clear(set);
    } catch (error) {
      const code = codeOf(error);
      if (!code || !finalRefusals.has(code)) return [...changed];
      store.markSet(set, { refused: code });
      continue;
    }
    // A newer change made while this one was travelling stays in the outbox.
    store.markSet(set, { sent: true });
    changed.add(set.session_id);
  }
  for (const finish of store.finishes(user).filter((item) => !item.sent)) {
    try {
      await server.finish(finish.session_id);
    } catch (error) {
      if (!finalRefusals.has(codeOf(error) ?? '')) return [...changed];
    }
    store.putFinish({ ...finish, sent: true });
    changed.add(finish.session_id);
  }
  return [...changed];
}

/** What the server already has. Read this before asking for a fresh copy of the workout. */
export interface Sent {
  sets: PendingSet[];
  finish: boolean;
}
export const listSent = (store: WorkoutStore, user: string, session: string): Sent => ({
  sets: store.sets(user, session).filter((set) => set.sent),
  finish: store.finishes(user).some((finish) => finish.session_id === session && finish.sent),
});
/** Let go of sent sets, once a copy of the workout that was asked for after sending is on the screen. */
export function dropSent(store: WorkoutStore, session: string, sent: Sent): void {
  sent.sets.forEach((set) => store.dropSet(set));
  if (sent.finish) store.dropFinish(session);
}

/** Lay the sets that wait on this phone over what the server last sent. */
export function withPending(view: SessionView, user: string, pending: PendingSet[], finishing = false): SessionView {
  const mine = pending.filter((set) => set.session_id === view.id && set.user_id === user);
  const replaced = new Set(mine.map((set) => set.key));
  const results: SetResult[] = view.results.filter((result) => !(result.user_id === user && replaced.has(setKey(user, result.session_exercise_id, result.set_number))));
  for (const { input } of mine) {
    if (!input) continue;
    const { skipped, ...rest } = input;
    const stored = view.results.find((result) => result.user_id === user && result.session_exercise_id === input.session_exercise_id && result.set_number === input.set_number);
    const target = { target_reps: stored?.target_reps ?? input.target_reps, target_seconds: stored?.target_seconds ?? input.target_seconds };
    results.push({ ...rest, ...target, user_id: user, status: setStatus(input.completed_reps ?? input.completed_seconds, target.target_reps ?? target.target_seconds, skipped) });
  }
  const members = finishing ? view.members.map((member) => (member.id === user ? { ...member, finished_at: member.finished_at ?? new Date().toISOString() } : member)) : view.members;
  return { ...view, members, results: results.sort((a, b) => a.set_number - b.set_number) };
}
