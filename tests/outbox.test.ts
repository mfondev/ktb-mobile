import { AppError } from '@/lib/errors';
import { newId } from '@/lib/ids';
import type { SetInput } from '@/lib/shared';
import type { SessionView } from '@/services/schemas';
import { dropSent, flush, keepClear, keepSet, listSent, type SetServer, withPending } from '@/lib/offline/outbox';
import { WorkoutStore } from '@/lib/offline/store';

const user = '11111111-1111-4111-8111-111111111111';
const exercise = '22222222-2222-4222-8222-222222222222';
const session = '33333333-3333-4333-8333-333333333333';
const set = (number: number, reps: number, at = new Date().toISOString()): SetInput => ({
  client_id: newId(), session_exercise_id: exercise, set_number: number, target_reps: 10, target_seconds: null, target_weight_kg: 60,
  completed_reps: reps, completed_seconds: null, actual_weight_kg: 60, skipped: false, reason: null, note: null, recorded_at: at,
});
const view = { id: session, results: [], members: [{ id: user, finished_at: null }], exercises: [] } as unknown as SessionView;

/** A stand-in for the database: one row per set, and it can lose its connection. */
class FakeServer implements SetServer {
  rows = new Map<string, SetInput>();
  finished: string[] = [];
  online = true;
  calls = 0;
  loseReply = false;
  async save(input: SetInput) {
    this.calls += 1;
    if (!this.online) throw new AppError('offline');
    this.rows.set(`${input.session_exercise_id}:${input.set_number}`, input);
    if (this.loseReply) { this.loseReply = false; throw new AppError('offline'); }
  }
  async clear({ session_exercise_id, set_number }: { session_exercise_id: string; set_number: number }) { this.rows.delete(`${session_exercise_id}:${set_number}`); }
  async finish(id: string) { if (!this.online) throw new AppError('offline'); this.finished.push(id); }
}

let name = 0;
let store: WorkoutStore;
let server: FakeServer;
beforeEach(() => {
  store = new WorkoutStore(`test-${(name += 1)}`);
  server = new FakeServer();
});

describe('sets logged without a connection', () => {
  it('survive a restart of the app and arrive once after reconnecting', async () => {
    server.online = false;
    keepSet(store, user, session, set(1, 10));
    keepSet(store, user, session, set(2, 7, new Date(Date.now() + 5).toISOString()));
    expect(await flush(store, user, server)).toEqual([]);
    store.close();
    store = new WorkoutStore(`test-${name}`); // the app was closed and opened again
    expect(withPending(view, user, store.sets(user)).results.map((r) => [r.completed_reps, r.status])).toEqual([[10, 'full'], [7, 'partial']]);
    server.online = true;
    // Two parts of the app notice the connection at the same moment.
    const [first] = await Promise.all([flush(store, user, server), flush(store, user, server)]);
    expect(first).toEqual([session]);
    expect(server.rows.size).toBe(2);
    expect(server.calls).toBe(3);
    dropSent(store, session, listSent(store, user, session));
    expect(store.sets(user)).toHaveLength(0);
  });

  it('stay on the screen between being sent and the next copy from the server', async () => {
    keepSet(store, user, session, set(1, 10));
    const askedBefore = listSent(store, user, session);
    await flush(store, user, server);
    dropSent(store, session, askedBefore);
    expect(withPending(view, user, store.sets(user)).results).toHaveLength(1);
    const askedAfter = listSent(store, user, session);
    keepSet(store, user, session, set(1, 8));
    dropSent(store, session, askedAfter);
    expect(store.sets(user).map((s) => [s.input?.completed_reps, s.sent])).toEqual([[8, false]]);
  });

  it('are sent again with the same ID when only the reply was lost', async () => {
    server.loseReply = true;
    keepSet(store, user, session, set(1, 10));
    const id = store.sets(user)[0]?.client_id;
    await flush(store, user, server);
    expect(store.sets(user)[0]?.sent).toBe(false);
    await flush(store, user, server);
    expect([...server.rows.values()].map((r) => r.client_id)).toEqual([id]);
  });

  it('keep a correction made while the first version was being sent', async () => {
    keepSet(store, user, session, set(1, 10));
    const save = server.save.bind(server);
    jest.spyOn(server, 'save').mockImplementationOnce(async (input) => { keepSet(store, user, session, set(1, 6)); return save(input); });
    await flush(store, user, server);
    expect(store.sets(user)[0]?.input?.completed_reps).toBe(6);
    await flush(store, user, server);
    expect([...server.rows.values()][0]?.completed_reps).toBe(6);
  });

  it('give a second change in the same moment a later time', () => {
    const at = new Date().toISOString();
    keepSet(store, user, session, set(1, 10, at));
    keepSet(store, user, session, set(1, 5, at));
    expect(store.sets(user)[0]?.recorded_at.localeCompare(at)).toBe(1);
  });

  it('can be cleared again', async () => {
    keepSet(store, user, session, set(1, 10));
    await flush(store, user, server);
    keepClear(store, user, session, exercise, 1);
    await flush(store, user, server);
    expect(server.rows.size).toBe(0);
  });

  it('stay on the phone when the server refuses them, without blocking the rest', async () => {
    keepSet(store, user, session, set(1, 10));
    keepSet(store, user, session, set(2, 9, new Date(Date.now() + 5).toISOString()));
    jest.spyOn(server, 'save').mockRejectedValueOnce(new AppError('not_found'));
    await flush(store, user, server);
    expect(store.sets(user).map((s) => [s.set_number, s.refused, s.sent])).toEqual([[1, 'not_found', false], [2, null, true]]);
    expect(server.rows.size).toBe(1);
  });

  it('are sent before the workout is finished', async () => {
    server.online = false;
    keepSet(store, user, session, set(1, 10));
    store.putFinish({ session_id: session, user_id: user, sent: false });
    await flush(store, user, server);
    expect(server.finished).toEqual([]);
    server.online = true;
    await flush(store, user, server);
    expect(server.finished).toEqual([session]);
    expect(server.rows.size).toBe(1);
  });

  it('belong to the person who logged them', async () => {
    keepSet(store, user, session, set(1, 10));
    await flush(store, 'someone-else', server);
    expect(server.calls).toBe(0);
  });
});
