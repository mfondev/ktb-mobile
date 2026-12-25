/**
 * The sample partner. Tobi joins a workout, does sets at a believable pace, sometimes stops at 7 of 10,
 * cheers, loses the connection for a moment and comes back. With this, one phone shows a whole live workout.
 */
import { newId } from '@/lib/ids';
import { useDev } from '@/stores/dev';
import type { SessionExercise } from '@/services/schemas';
import { greet, hearPhone, tell } from './bus';
import { people } from './seed';
import { finishSession, join, leaveSession, notify, saveSet, startMembers } from './sessions';
import { type StoredSession, saveState, state } from './state';

/** What a sample person can do on the sample server. The server hands these over, so that the two files do not import each other. */
type Hands = {
  addMessage: (chatId: string, message: { id: string; sender_id: string; kind: 'text'; body: string; attachment: null }) => void;
  connect: (me: string, other: string) => string;
  didItToo: (messageId: string, me: string) => string;
  readChat: (chatId: string, me: string) => void;
};
let hands: Hands | null = null;
export const giveHands = (given: Hands): void => void (hands = given);

const second = 1000;
/** How long each thing takes. */
export const pace = { join: 3.5 * second, set: 6 * second, away: 9 * second, answer: 1.5 * second, type: 2.5 * second };

const running = new Map<string, ReturnType<typeof setTimeout>>();
const connected = new Map<string, boolean>();
const awayOnce = new Set<string>();

function later(key: string, ms: number, act: () => void): void {
  clearTimeout(running.get(key));
  running.set(key, setTimeout(() => {
    running.delete(key);
    act();
  }, ms));
}
export function stopPartners(): void {
  running.forEach(clearTimeout);
  running.clear();
  connected.clear();
  awayOnce.clear();
}

const sessionById = (id: string) => state().sessions.find((session) => session.id === id);
/** The sample person in a workout, if there is one besides the phone's owner. */
const botIn = (session: StoredSession) => session.members.find((member) => member.user_id === people.tobi || member.user_id === people.zainab);

export const isConnected = (sessionId: string): boolean => connected.get(sessionId) ?? false;
function setConnected(session: StoredSession, value: boolean): void {
  connected.set(session.id, value);
  const bot = botIn(session);
  tell(`session:${session.id}`, { event: 'here', here: value && bot ? [bot.user_id] : [] });
}

/** The next set of a person, in the order of the plan. */
export function nextSet(session: Pick<StoredSession, 'exercises' | 'results'>, user: string): { exercise: SessionExercise; set: number } | null {
  for (const exercise of session.exercises) {
    if (exercise.removed_at) continue;
    for (let set = 1; set <= exercise.target_sets; set += 1) if (!session.results.some((result) => result.user_id === user && result.session_exercise_id === exercise.id && result.set_number === set)) return { exercise, set };
  }
  return null;
}

const cheers = ['Strong!', 'One more!', 'Nice form!'];

/** Does one set. Every third set stops short, so that "7 of 10" is easy to see. */
function doSet(session: StoredSession, bot: string, exercise: SessionExercise, set: number): void {
  const target = exercise.target_reps ?? exercise.target_seconds ?? 10;
  const short = set === 3 && target > 3;
  const done = short ? Math.round(target * 0.7) : target;
  const heavier = exercise.target_weight_kg ? Math.round((exercise.target_weight_kg * 1.4) / 2.5) * 2.5 : null;
  saveSet(exercise.id, set, bot, {
    client_id: newId(), target_reps: exercise.target_reps, target_seconds: exercise.target_seconds, target_weight_kg: exercise.target_weight_kg,
    completed_reps: exercise.kind === 'reps' ? done : null, completed_seconds: exercise.kind === 'time' ? done : null, actual_weight_kg: heavier,
    skipped: false, reason: short ? 'tired' : null, note: null, recorded_at: new Date().toISOString(),
  });
  if (set === 2 && isConnected(session.id)) tell(`session:${session.id}`, { event: 'cheer', from: bot, text: cheers[session.exercises.indexOf(exercise) % cheers.length] });
}

/** One step of the partner's workout. Each step plans the next one. */
function train(id: string): void {
  const session = sessionById(id);
  const bot = session && botIn(session);
  if (!session || bot?.state !== 'joined' || bot.finished_at || session.status === 'finished') return;
  const forced = useDev.getState().partner;
  if (forced === 'leaves') {
    leaveSession(id, bot.user_id);
    setConnected(session, false);
    return;
  }
  if (forced === 'away') {
    if (isConnected(id)) setConnected(session, false);
    later(id, 2 * second, () => train(id));
    return;
  }
  if (!isConnected(id)) setConnected(session, true);
  if (session.mode === 'live' && session.status === 'waiting') {
    later(id, second, () => train(id));
    return;
  }
  const other = session.members.find((member) => member.user_id !== bot.user_id);
  const done = (user: string) => session.results.filter((result) => result.user_id === user).length;
  const next = nextSet(session, bot.user_id);
  if (!next) {
    // The partner stays until the other person is done too, or nearly.
    if (other && other.state === 'joined' && !other.finished_at && nextSet(session, other.user_id)) later(id, 2 * second, () => train(id));
    else {
      finishSession(id, bot.user_id);
      saveState();
    }
    return;
  }
  if (session.mode === 'live' && session.rest_ends_at && Date.parse(session.rest_ends_at) > Date.now()) {
    waitForRest(id);
    return;
  }
  // Nobody trains far ahead of their partner.
  if (session.mode === 'live' && other && other.state === 'joined' && !other.finished_at && done(bot.user_id) > done(other.user_id)) {
    later(id, second, () => train(id));
    return;
  }
  if (session.mode === 'later' && !bot.started_at) startMembers(session, bot.user_id);
  doSet(session, bot.user_id, next.exercise, next.set);
  if (done(bot.user_id) === 4 && !awayOnce.has(id)) {
    awayOnce.add(id);
    later(id, 2 * second, () => {
      setConnected(session, false);
      later(id, pace.away, () => train(id));
    });
    return;
  }
  later(id, pace.set, () => train(id));
}

/** Rests like the other person, also when they skip or add time, and then takes a moment to do the set. */
function waitForRest(id: string): void {
  later(id, second, () => {
    const until = sessionById(id)?.rest_ends_at;
    if (until && Date.parse(until) > Date.now()) waitForRest(id);
    else later(id, pace.set, () => train(id));
  });
}

function joinSoon(id: string, bot: string): void {
  later(id, pace.join, () => {
    const session = sessionById(id);
    if (!session || session.status === 'finished') return;
    join(session, bot);
    setConnected(session, true);
    later(id, pace.set, () => train(id));
  });
}

/** What the sample server tells the sample people. */
export const invited = {
  /** An invitation by name. The sample person says yes after a moment. */
  toSession: (id: string, bot: string) => {
    if (bot === people.tobi || bot === people.zainab) joinSoon(id, bot);
  },
  /** Somebody opened a lobby and has no partner yet. If the link is shared and nobody comes, Tobi does. */
  toLobby: (id: string, me: string) => {
    if (state().partnerships.some(({ a, b, status }) => status === 'accepted' && (a === me || b === me))) return;
    later(id, 4 * pace.join, () => {
      const session = sessionById(id);
      if (session?.members.length === 1) joinSoon(id, me === people.tobi ? people.zainab : people.tobi);
    });
  },
  /** The phone's owner accepted a workout that a sample person made. */
  joined: (id: string) => later(id, pace.answer, () => train(id)),
  toPartner: (bot: string, me: string) => {
    if (bot !== people.tobi && bot !== people.zainab) return notify(bot, me, 'partner_request');
    later(`request:${bot}`, pace.join, () => void hands?.connect(bot, me));
  },
};

const answers = ['Nice. I will match that.', 'See you at the gym.', 'My legs still hurt, but I am in.', 'Good. Same weights as last time?'];

/** The sample person reads a message, types, and answers. After a workout card, they do the workout too. */
export function wroteTo(chatId: string, me: string, message: { id: string; kind: 'text' | 'photo' | 'workout' }): void {
  const bot = state().chats.find((chat) => chat.id === chatId)?.members.find((member) => member.user_id !== me)?.user_id;
  if (bot !== people.tobi && bot !== people.zainab) return;
  later(`chat:${chatId}`, pace.answer, () => {
    hands?.readChat(chatId, bot);
    tell(`conversation:${chatId}`, { event: 'typing', from: bot });
    later(`chat:${chatId}`, pace.type, () => {
      const count = state().chats.find((chat) => chat.id === chatId)?.messages.length ?? 0;
      const text = message.kind === 'workout' ? 'Doing this one now.' : (answers[count % answers.length] ?? 'Nice.');
      hands?.addMessage(chatId, { id: newId(), sender_id: bot, kind: 'text', body: text, attachment: null });
      if (message.kind === 'workout') later(`reply:${message.id}`, pace.set, () => answerCard(message.id, bot));
    });
  });
}
function answerCard(messageId: string, bot: string): void {
  const session = sessionById(hands?.didItToo(messageId, bot) ?? '');
  if (!session) return;
  for (let next = nextSet(session, bot); next; next = nextSet(session, bot)) doSet(session, bot, next.exercise, next.set);
  finishSession(session.id, bot);
}

/** After a restart, partners carry on in workouts that were still running. */
export function resumePartners(me: string): void {
  for (const session of state().sessions) {
    const bot = botIn(session);
    if (session.status === 'finished' || !bot || bot.user_id === me || !session.members.some((member) => member.user_id === me && member.state === 'joined')) continue;
    if (bot.state === 'invited') joinSoon(session.id, bot.user_id);
    else later(session.id, pace.answer, () => train(session.id));
  }
}

// A cheer from the phone gets one back.
hearPhone((room, news) => {
  const id = room.split(':')[1] ?? '';
  const session = room.startsWith('session:') ? sessionById(id) : undefined;
  const bot = session && botIn(session);
  if (news.event !== 'cheer' || !bot || !isConnected(id)) return;
  later(`cheer:${id}`, pace.answer, () => tell(room, { event: 'cheer', from: bot.user_id, text: 'Breathe' }));
});

greet((room, listener) => {
  const id = room.split(':')[1] ?? '';
  const session = room.startsWith('session:') ? sessionById(id) : undefined;
  const bot = session && botIn(session);
  if (bot) setTimeout(() => listener({ event: 'here', here: isConnected(id) ? [bot.user_id] : [] }), 0);
});
