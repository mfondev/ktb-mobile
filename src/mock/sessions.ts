/** The rules of a workout. */
import { AppError } from '@/lib/errors';
import { newId } from '@/lib/ids';
import { type Mode, setStatus } from '@/lib/shared';
import type { ExerciseDraft, Person, SessionSummary, SessionView, SetResult } from '@/services/schemas';
import { tell } from './bus';
import { libraryExercises } from './seed';
import { type StoredMember, type StoredSession, saveState, state } from './state';

export const now = () => new Date().toISOString();

export function personOf(id: string): Person {
  const user = state().users.find((item) => item.id === id);
  if (!user) throw new AppError('not_found');
  return { id, name: user.name ?? '', username: user.username ?? '', plate_colour: user.plate_colour, avatar_id: user.avatar_id };
}
export const isBlocked = (one: string, two: string) => state().blocks.some(({ blocker, blocked }) => (blocker === one && blocked === two) || (blocker === two && blocked === one));
export const partnershipOf = (one: string, two: string) => state().partnerships.find(({ a, b }) => (a === one && b === two) || (a === two && b === one));
export const arePartners = (one: string, two: string) => partnershipOf(one, two)?.status === 'accepted' && !isBlocked(one, two);

type NoticeAbout = { session_id?: string; conversation_id?: string };
export function notify(to: string, from: string, kind: 'partner_request' | 'partner_accepted' | 'session_invite' | 'session_joined' | 'card_done', { session_id, conversation_id }: NoticeAbout = {}): void {
  if (isBlocked(to, from)) return;
  const row = { user_id: to, actor_id: from, kind, session_id: session_id ?? null, conversation_id: conversation_id ?? null };
  const data = state();
  data.notices = data.notices.filter((item) => !(item.user_id === to && item.actor_id === from && item.kind === kind && item.session_id === row.session_id && item.conversation_id === row.conversation_id));
  data.notices.unshift({ id: newId(), created_at: now(), read_at: null, ...row });
  tell(`user:${to}`, { event: 'notice' });
}
export function takeBackNotices(match: (notice: ReturnType<typeof state>['notices'][number]) => boolean): void {
  const data = state();
  const gone = data.notices.filter(match);
  data.notices = data.notices.filter((item) => !match(item));
  for (const { user_id } of gone) tell(`user:${user_id}`, { event: 'notice' });
}

export function changed(session: StoredSession): void {
  saveState();
  tell(`session:${session.id}`, { event: 'changed' });
}

/** A workout for someone who takes part in it. For everyone else it does not exist. */
export function sessionFor(id: string, me: string, states: StoredMember['state'][] = ['joined']): StoredSession {
  const session = state().sessions.find((item) => item.id === id);
  const mine = session?.members.find((member) => member.user_id === me);
  if (!session || !mine || !states.includes(mine.state)) throw new AppError('not_found');
  return session;
}
export function assertOpen(session: StoredSession): void {
  if (session.status === 'finished') throw new AppError('session_finished');
}
export function assertLead(session: StoredSession, me: string): void {
  if (session.lead_id !== me) throw new AppError('only_the_lead');
}
export function sessionOfExercise(id: string): StoredSession {
  const session = state().sessions.find((item) => item.exercises.some((exercise) => exercise.id === id));
  if (!session) throw new AppError('not_found');
  return session;
}

const libraryOf = (id: string | null) => (id ? [...libraryExercises, ...state().exercises].find((exercise) => exercise.id === id) : undefined);

export function insertExercise(session: StoredSession, me: string, item: ExerciseDraft & { id?: string }): string {
  if (item.id && session.exercises.some((exercise) => exercise.id === item.id)) return item.id;
  if (session.exercises.length >= 60) throw new AppError('too_many_exercises');
  const known = libraryOf(item.exercise_id);
  const kind = known?.kind ?? item.kind;
  const id = item.id ?? newId();
  session.exercises.push({
    id, exercise_id: known?.id ?? null, name: known?.name ?? item.name, kind, muscle_group: known?.muscle_group ?? item.muscle_group, instructions: known?.instructions ?? '',
    target_sets: item.target_sets, target_reps: kind === 'reps' ? item.target_reps : null, target_seconds: kind === 'time' ? item.target_seconds : null, target_weight_kg: item.target_weight_kg,
    note: item.note, position: session.exercises.length, added_by: me, removed_at: null, created_at: now(),
  });
  return id;
}

export function createSession(me: string, plan: { name: string; mode: Mode; exercises: ExerciseDraft[]; source_message_id?: string }): StoredSession {
  const solo = plan.mode === 'solo';
  const time = now();
  const session: StoredSession = {
    id: newId(), name: plan.name, mode: plan.mode, status: solo ? 'live' : 'waiting', lead_id: me, created_by: me, created_at: time, partner_can_add: false, rest_seconds: 90, rest_ends_at: null,
    started_at: solo ? time : null, finished_at: null, source_message_id: plan.source_message_id ?? null, invite_token: solo ? null : newId(),
    members: [{ user_id: me, state: 'joined', joined_at: time, started_at: solo ? time : null, finished_at: null, note: null, photo_id: null }], exercises: [], results: [], notes: [],
  };
  for (const item of plan.exercises) insertExercise(session, me, item);
  state().sessions.unshift(session);
  saveState();
  return session;
}

/** Puts someone into a workout, after an invitation or through a link. */
export function join(session: StoredSession, me: string): void {
  const mine = session.members.find((member) => member.user_id === me);
  if (mine?.state === 'joined') return;
  assertOpen(session);
  const other = session.members.find((member) => member.user_id !== me && member.state !== 'invited');
  if (other && isBlocked(me, other.user_id)) throw new AppError('not_found');
  if (!mine) {
    session.members = session.members.filter((member) => member.state !== 'invited');
    if (session.members.length >= 2) throw new AppError('session_full');
  }
  const time = now();
  const place: StoredMember = { user_id: me, state: 'joined', joined_at: mine?.joined_at ?? time, started_at: mine?.started_at ?? (session.mode === 'live' && session.status === 'live' ? time : null), finished_at: null, note: mine?.note ?? null, photo_id: mine?.photo_id ?? null };
  session.members = [...session.members.filter((member) => member.user_id !== me), place];
  session.invite_token = null;
  session.lead_id ??= me;
  takeBackNotices((notice) => notice.session_id === session.id && notice.kind === 'session_invite');
  if (other) notify(other.user_id, me, 'session_joined', { session_id: session.id });
  changed(session);
}

/** Starts the clock: for both people in a live workout, and only for this person in a "later" one. */
export function startMembers(session: StoredSession, me: string): void {
  const time = now();
  if (session.status === 'waiting') Object.assign(session, { status: 'live', started_at: session.started_at ?? time });
  for (const member of session.members) if (member.state === 'joined' && !member.started_at && (session.mode === 'live' || member.user_id === me)) member.started_at = time;
}

export function handOverLead(session: StoredSession, from: string): boolean {
  const next = session.members.find((member) => member.user_id !== from && member.state === 'joined' && !member.finished_at);
  if (!next) return false;
  if (session.lead_id === from) session.lead_id = next.user_id;
  return true;
}

function close(session: StoredSession, me: string): void {
  const time = now();
  Object.assign(session, { status: 'finished', started_at: session.started_at ?? time, finished_at: time, invite_token: null, rest_ends_at: null });
  for (const chat of state().chats) {
    const card = chat.messages.find((message) => message.id === session.source_message_id);
    if (!card) continue;
    notify(card.sender_id, me, 'card_done', { conversation_id: chat.id });
    tell(`conversation:${chat.id}`, { event: 'changed' });
  }
}

/** Finishing is personal, so one person can stop while the other carries on. */
export function finishSession(id: string, me: string): void {
  const session = sessionFor(id, me);
  if (session.status === 'finished') return;
  const time = now();
  const mine = session.members.find((member) => member.user_id === me);
  if (mine) Object.assign(mine, { finished_at: mine.finished_at ?? time, started_at: mine.started_at ?? time });
  const going = () => Object.assign(session, { status: 'live', started_at: session.started_at ?? time });
  if (session.members.some((member) => member.user_id !== me && member.state === 'joined' && !member.finished_at)) {
    handOverLead(session, me);
    going();
  } else if (session.mode === 'later' && (session.members.length < 2 || session.members.some((member) => member.state === 'invited'))) {
    Object.assign(going(), { rest_ends_at: null });
  } else close(session, me);
  changed(session);
}

export function leaveSession(id: string, me: string): void {
  const session = sessionFor(id, me);
  const time = now();
  const trained = session.results.some((result) => result.user_id === me);
  const mine = session.members.find((member) => member.user_id === me);
  if (mine) Object.assign(mine, { state: 'left', finished_at: mine.finished_at ?? (trained ? time : null) });
  if (session.status !== 'finished') {
    if (session.lead_id === me && !handOverLead(session, me)) session.lead_id = null;
    if (!session.members.some((member) => member.user_id !== me && member.state === 'joined' && !member.finished_at)) {
      close(session, me);
      session.members = session.members.filter((member) => member.state !== 'invited');
      takeBackNotices((notice) => notice.session_id === id && notice.kind === 'session_invite');
    }
  }
  changed(session);
}

/** A set as the phone sends it. */
export type SentSet = Omit<SetResult, 'id' | 'user_id' | 'session_exercise_id' | 'set_number' | 'status'> & { skipped: boolean };

/** Saves one set. Sending it again is safe, and an older copy never replaces a newer one. */
export function saveSet(exerciseId: string, set_number: number, user_id: string, sent: SentSet): SetResult {
  const session = sessionOfExercise(exerciseId);
  sessionFor(session.id, user_id, ['joined', 'left']);
  const exercise = session.exercises.find((item) => item.id === exerciseId);
  if (!exercise) throw new AppError('not_found');
  if (session.status === 'waiting' || session.mode === 'later') startMembers(session, user_id);
  const inReps = exercise.kind === 'reps';
  const done = inReps ? sent.completed_reps : sent.completed_seconds;
  if (!sent.skipped && done === null) throw new AppError('invalid_result');
  const before = session.results.find((result) => result.user_id === user_id && result.session_exercise_id === exerciseId && result.set_number === set_number);
  if (before && before.recorded_at >= sent.recorded_at) return before;
  const target_reps = before ? before.target_reps : inReps ? sent.target_reps : null;
  const target_seconds = before ? before.target_seconds : inReps ? null : sent.target_seconds;
  const result: SetResult = {
    id: before?.id ?? newId(), client_id: sent.client_id, user_id, session_exercise_id: exerciseId, set_number, target_reps, target_seconds, target_weight_kg: before?.target_weight_kg ?? sent.target_weight_kg,
    completed_reps: inReps && !sent.skipped ? done : null, completed_seconds: !inReps && !sent.skipped ? done : null, actual_weight_kg: sent.skipped ? null : sent.actual_weight_kg,
    status: setStatus(done, inReps ? target_reps : target_seconds, sent.skipped), reason: sent.reason, note: sent.note, recorded_at: sent.recorded_at,
  };
  session.results = [...session.results.filter((item) => item !== before), result].sort((a, b) => a.set_number - b.set_number);
  changed(session);
  return result;
}

/** One workout, as one person may see it. */
export function viewSession(id: string, me: string): SessionView {
  const session = sessionFor(id, me, ['invited', 'joined', 'left']);
  const mine = session.members.find((member) => member.user_id === me);
  const sees = (user: string) => user === me || (mine?.state === 'joined' && !isBlocked(user, me));
  const { created_at: _created, created_by: _by, ...shared } = session;
  return {
    ...shared, server_now: now(), my_state: mine?.state ?? 'left', invite_token: mine?.state === 'joined' && session.lead_id === me ? session.invite_token : null,
    members: session.members.filter((member) => sees(member.user_id) || (mine?.state === 'invited' && member.state === 'joined'))
      .map(({ user_id, note, photo_id, ...member }) => ({ ...personOf(user_id), ...member, note: user_id === me ? note : null, photo_id: user_id === me ? photo_id : null })),
    results: session.results.filter((result) => sees(result.user_id)),
    notes: session.notes.filter((note) => sees(note.user_id) && (note.note !== null || note.photo_id !== null)),
  };
}

const volume = (results: SetResult[]) => results.reduce((sum, result) => sum + (result.completed_reps ?? 0) * (result.actual_weight_kg ?? 0), 0);

export function sessionsOf(me: string, finished: boolean, limit: number): SessionSummary[] {
  return state().sessions
    .flatMap((session) => {
      const mine = session.members.find((member) => member.user_id === me);
      if (!mine || (finished ? !mine.finished_at : Boolean(mine.finished_at) || mine.state === 'left' || session.status === 'finished')) return [];
      const other = session.members.find((member) => member.user_id !== me && !isBlocked(member.user_id, me));
      const results = session.results.filter((result) => result.user_id === me && result.status !== 'skipped');
      return [{
        id: session.id, name: session.name, mode: session.mode, status: session.status, my_state: mine.state, created_at: session.created_at, started_at: mine.started_at, finished_at: mine.finished_at,
        partner: other ? personOf(other.user_id) : null, exercise_count: session.exercises.filter((exercise) => !exercise.removed_at).length, set_count: results.length, volume_kg: volume(results),
      }];
    })
    .sort((a, b) => (finished ? (b.finished_at ?? '').localeCompare(a.finished_at ?? '') : b.created_at.localeCompare(a.created_at)))
    .slice(0, limit);
}

/** Every set that someone has done, with its exercise, the latest first. */
export function setsOf(me: string) {
  return state().sessions
    .flatMap((session) => session.results.filter((result) => result.user_id === me && result.status !== 'skipped').flatMap((result) => {
      const exercise = session.exercises.find((item) => item.id === result.session_exercise_id);
      return exercise?.exercise_id ? [{ ...result, session_id: session.id, exercise_id: exercise.exercise_id, exercise }] : [];
    }))
    .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
}
type DoneSet = ReturnType<typeof setsOf>[number];

const most = (values: (number | null)[]) => {
  const known = values.filter((value) => value !== null);
  return known.length ? Math.max(...known) : null;
};
export const bestsOf = (sets: DoneSet[]) => ({
  best_weight_kg: most(sets.filter((set) => (set.completed_reps ?? 0) > 0).map((set) => set.actual_weight_kg)),
  best_reps: most(sets.map((set) => set.completed_reps)),
  best_seconds: most(sets.map((set) => set.completed_seconds)),
});
export const volumeOf = volume;
export function groupBy<T>(list: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of list) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  return groups;
}
