import { act } from '@testing-library/react-native';
import { codeOf } from '@/lib/errors';
import { newId } from '@/lib/ids';
import type { SetInput } from '@/lib/shared';
import { useDev } from '@/stores/dev';
import { useLogin } from '@/stores/session';
import * as auth from '@/services/auth';
import { follow, type News } from '@/services/live';
import * as messages from '@/services/messages';
import * as partners from '@/services/partners';
import * as sessions from '@/services/sessions';
import type { SessionView } from '@/services/schemas';
import * as users from '@/services/users';
import * as workouts from '@/services/workouts';
import { pace, stopPartners } from '@/mock/partner';
import { people, sampleChat, sampleEmail } from '@/mock/seed';
import { reopenState, resetState, saveStateNow } from '@/mock/state';

const refusal = (work: Promise<unknown>) => work.then(() => 'accepted', codeOf);
/** Lets time pass for the sample partner. */
const pass = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  jest.useFakeTimers();
  stopPartners();
  resetState();
  useDev.setState({ network: 'normal', answer: 'normal', partner: 'normal', loginExpired: false });
  useLogin.getState().logIn(`sample-${people.ada}`, true);
});
afterEach(() => jest.useRealTimers());

describe('login codes', () => {
  const email = 'new@example.com';
  beforeEach(() => auth.requestCode(email).then(() => undefined));

  it('let a new person in, who then needs a profile', async () => {
    const answer = await auth.logIn(email, '123456');
    expect(answer.has_profile).toBe(false);
    useLogin.getState().logIn(answer.token, false);
    const profile = await users.createProfile({ name: 'Efe', username: 'efe', weight_unit: 'lb', length_unit: 'in', plate_colour: 'red', time_zone: 'Africa/Lagos' });
    expect(profile).toMatchObject({ name: 'Efe', email });
    await jest.advanceTimersByTimeAsync(61_000);
    await auth.requestCode(email);
    expect((await auth.logIn(email, '123456')).has_profile).toBe(true);
  });
  it('refuse a wrong code', async () => expect(await refusal(auth.logIn(email, '000000'))).toBe('code_invalid'));
  it('refuse a code that was used already', async () => {
    await auth.logIn(email, '123456');
    expect(await refusal(auth.logIn(email, '123456'))).toBe('code_invalid');
  });
  it('refuse a code after 10 minutes', async () => {
    await jest.advanceTimersByTimeAsync(10 * 60_000 + 1);
    expect(await refusal(auth.logIn(email, '123456'))).toBe('code_invalid');
  });
  it('lock after 5 wrong tries, also for the right code', async () => {
    for (let n = 0; n < 5; n += 1) await refusal(auth.logIn(email, '000000'));
    expect(await refusal(auth.logIn(email, '123456'))).toBe('code_locked');
  });
  it('are sent at most once a minute', async () => {
    expect(await refusal(auth.requestCode(email))).toBe('code_wait');
    await jest.advanceTimersByTimeAsync(60_001);
    expect(await refusal(auth.requestCode(email))).toBe('accepted');
  });
});

describe('every sample answer', () => {
  it('has the shape that the screens expect', async () => {
    const dashboard = await users.getDashboard();
    expect(dashboard.finished).toHaveLength(6);
    expect(dashboard.meals.length).toBeGreaterThan(0);
    expect(await workouts.getExercises()).toHaveLength(65);
    const bests = await workouts.getBests();
    expect(bests.find((best) => best.name === 'Bench press')).toMatchObject({ best_weight_kg: 51.25, best_weight_reps: 10, sessions: 6 });
    expect(await messages.getMessages(sampleChat)).toHaveLength(4);
  });
  it('is kept when the app restarts', async () => {
    await users.updateMe({ goal: 'Squat 100' });
    saveStateNow();
    reopenState();
    expect((await users.getMe()).goal).toBe('Squat 100');
  });
});

const plan = [{ exercise_id: null, name: 'Bench press', kind: 'reps' as const, muscle_group: 'chest' as const, target_sets: 3, target_reps: 10, target_seconds: null, target_weight_kg: 60, note: null }];
const mySet = (view: SessionView, set_number: number, reps: number): SetInput => ({
  client_id: newId(), session_exercise_id: view.exercises[0]?.id ?? '', set_number, target_reps: 10, target_seconds: null, target_weight_kg: 60,
  completed_reps: reps, completed_seconds: null, actual_weight_kg: 60, skipped: false, reason: null, note: null, recorded_at: new Date().toISOString(),
});

describe('the sample partner', () => {
  it('joins, trains, stops at 7 of 10, loses the connection, returns and finishes', async () => {
    const { id } = await sessions.createSession({ name: 'Push day', mode: 'live', exercises: [...plan, ...plan] });
    const news: News[] = [];
    const stop = follow(`session:${id}`, (item) => news.push(item));
    await sessions.inviteToSession(id, people.tobi);
    expect((await sessions.getSession(id)).members.find((member) => member.id === people.tobi)?.state).toBe('invited');
    await pass(pace.join + 100);
    expect((await sessions.getSession(id)).members.find((member) => member.id === people.tobi)?.state).toBe('joined');
    expect(news.at(-1)).toEqual({ event: 'here', here: [people.tobi] });

    await sessions.startSession(id);
    let view = await sessions.getSession(id);
    for (const exercise of view.exercises) for (let set = 1; set <= 3; set += 1) await sessions.saveSet({ ...mySet(view, set, 10), session_exercise_id: exercise.id });
    await pass(pace.set * 3 + 1000);
    view = await sessions.getSession(id);
    const his = view.results.filter((result) => result.user_id === people.tobi);
    expect(his.map((result) => result.completed_reps)).toEqual([10, 10, 7]);
    expect(his[2]).toMatchObject({ status: 'partial', reason: 'tired' });
    expect(news.some((item) => item.event === 'cheer')).toBe(true);

    await pass(pace.set + 2100);
    expect(news.filter((item) => item.event === 'here').at(-1)?.here).toEqual([]);
    await pass(pace.away + 100);
    expect(news.filter((item) => item.event === 'here').at(-1)?.here).toEqual([people.tobi]);

    await pass(pace.set * 4);
    view = await sessions.getSession(id);
    expect(view.members.find((member) => member.id === people.tobi)?.finished_at).not.toBeNull();
    await sessions.finishSession(id);
    expect((await sessions.getSession(id)).status).toBe('finished');
    stop();
  });

  it('can be made to leave from the developer menu', async () => {
    const { id } = await sessions.createSession({ name: 'Push day', mode: 'live', exercises: plan });
    await sessions.inviteToSession(id, people.tobi);
    await pass(pace.join + 100);
    await sessions.startSession(id);
    useDev.getState().set({ partner: 'leaves' });
    await pass(pace.set + 1000);
    expect((await sessions.getSession(id)).members.find((member) => member.id === people.tobi)?.state).toBe('left');
  });

  it('answers a message and does a shared workout too', async () => {
    const card = (await users.getDashboard()).finished[0];
    await messages.sendWorkout(sampleChat, newId(), card?.id ?? '');
    await pass(pace.answer + pace.type + pace.set + 500);
    const list = await messages.getMessages(sampleChat);
    expect(list[0]).toMatchObject({ sender_id: people.tobi, body: 'Doing this one now.' });
    expect(list[1]?.attachment?.reply).toMatchObject({ user_id: people.tobi, status: 'finished', session_id: null });
  });
});

describe('sending twice', () => {
  it('stores a message and a set once', async () => {
    const id = newId();
    await messages.sendMessage(sampleChat, id, 'Hello');
    await messages.sendMessage(sampleChat, id, 'Hello');
    expect((await messages.getMessages(sampleChat)).filter((message) => message.id === id)).toHaveLength(1);
    const { id: session } = await sessions.createSession({ name: 'Solo', mode: 'solo', exercises: plan });
    const set = mySet(await sessions.getSession(session), 1, 7);
    await sessions.saveSet(set);
    await sessions.saveSet(set);
    expect((await sessions.getSession(session)).results).toHaveLength(1);
  });
});

describe('"I did it too"', () => {
  it('opens the workout, and the card then shows both results', async () => {
    const card = (await messages.getMessages(sampleChat)).find((message) => message.kind === 'workout');
    const { session_id } = await messages.didItToo(card?.id ?? '');
    expect((await messages.didItToo(card?.id ?? '')).session_id).toBe(session_id);
    const view = await sessions.getSession(session_id);
    await sessions.saveSet(mySet(view, 1, 8));
    await sessions.finishSession(session_id);
    const after = (await messages.getMessages(sampleChat)).find((message) => message.id === card?.id);
    expect(after?.attachment?.reply).toMatchObject({ user_id: people.ada, status: 'finished', session_id });
    expect(after?.attachment?.reply?.exercises[0]?.results[0]).toMatchObject({ completed_reps: 8, target_reps: 10 });
    expect(after?.attachment?.card?.exercises[0]?.results).toHaveLength(3);
  });
});

describe('partners', () => {
  it('can be blocked, which ends the chat and hides it', async () => {
    await partners.blockPerson(people.tobi);
    expect(await messages.getChats()).toHaveLength(0);
    expect((await partners.getBlocked()).map((person) => person.name)).toEqual(['Tobi']);
  });
  it('never learn whether a username exists', async () => expect(await partners.requestPartner('nobody_here')).toEqual({ sent: true }));
});

describe('forced states', () => {
  it('make every request fail, come back empty, or end the login', async () => {
    useDev.getState().set({ network: 'offline' });
    expect(await refusal(users.getMe())).toBe('offline');
    useDev.getState().set({ network: 'normal', answer: 'empty' });
    expect((await users.getDashboard()).finished).toEqual([]);
    useDev.getState().set({ answer: 'error' });
    expect(await refusal(users.getMe())).toBe('failed');
    useDev.getState().set({ answer: 'normal', loginExpired: true });
    expect(await refusal(users.getMe())).toBe('not_signed_in');
    expect(useLogin.getState()).toMatchObject({ token: null, expired: true });
    expect(sampleEmail).toBe('ada@example.com');
  });
});
