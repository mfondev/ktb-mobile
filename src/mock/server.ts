/**
 * The sample data's own rules: what each request answers, who may do what, and what is saved.
 * It all runs on this phone, and `services` is the only part of the app that asks it anything.
 */
import { AppError } from '@/lib/errors';
import { newId } from '@/lib/ids';
import { type MealItem, addDays, cleanAiFood, dayIn, startOfDayIn } from '@/lib/shared';
import type { Method, PhotoFile } from '@/services/client';
import type { Chat, ChatMessage, Exercise, ExerciseDraft, Meal, Measurement, Partner, Pose, Profile, Template, WeightEntry } from '@/services/schemas';
import { tell } from './bus';
import { sampleEstimate } from './estimate';
import { dropFile, keepFile } from './files';
import { giveHands, invited, resumePartners, wroteTo } from './partner';
import { libraryExercises } from './seed';
import { arePartners, assertLead, assertOpen, bestsOf, changed, createSession, finishSession, groupBy, handOverLead, insertExercise, isBlocked, join, leaveSession, notify, now, partnershipOf, personOf, saveSet, type SentSet, sessionFor, sessionOfExercise, sessionsOf, setsOf, startMembers, takeBackNotices, viewSession, volumeOf } from './sessions';
import { type State, type StoredChat, type StoredUser, saveState, state } from './state';

/** The code that always works with sample data. Only a development build shows it. */
export const sampleCode = '123456';
const minute = 60_000;
const dailyAi = 20;

interface Ask<B> {
  me: string;
  user: StoredUser;
  params: string[];
  query: URLSearchParams;
  body: B;
  photo: PhotoFile | null;
}
type Handler = (ask: Ask<never>) => unknown;
const routes: { method: Method; pattern: RegExp; handler: Handler; open: boolean }[] = [];
/** Adds an address. `:x` stands for one part of it. The body is typed by the handler, as `services/` sends it. */
function on<B>(method: Method, path: string, handler: (ask: Ask<B>) => unknown, open = false): void {
  routes.push({ method, pattern: new RegExp(`^${path.replaceAll(/:\w+/g, '([^/]+)')}$`), handler: handler as Handler, open });
}
const param = (ask: { params: string[] }, index = 0): string => ask.params[index] ?? '';

// ---------------------------------------------------------------- Login

on<{ email: string }>('POST', '/auth/codes', ({ body }) => {
  const kept = state().codes[body.email];
  if (kept && !kept.used && Date.now() - kept.sent_at < minute) throw new AppError('code_wait');
  state().codes[body.email] = { sent_at: Date.now(), expires_at: Date.now() + 10 * minute, tries: 0, used: false };
  saveState();
  return { sent: true };
}, true);

on<{ email: string; code: string }>('POST', '/auth/login', ({ body }) => {
  const kept = state().codes[body.email];
  if (!kept || kept.used || kept.expires_at < Date.now()) throw new AppError('code_invalid');
  if (kept.tries >= 5) throw new AppError('code_locked');
  if (body.code !== sampleCode) {
    kept.tries += 1;
    saveState();
    throw new AppError('code_invalid');
  }
  kept.used = true;
  let user = state().users.find((item) => item.email === body.email);
  if (!user) {
    user = {
      id: newId(), email: body.email, name: null, username: null, weight_unit: 'kg', length_unit: 'cm', adult_confirmed_at: null, goal: null, plate_colour: 'red', time_zone: 'UTC',
      hide_weight: false, hide_calories: false, hide_body_photos: false, ai_consent_at: null, avatar_id: null, created_at: now(),
    };
    state().users.push(user);
  }
  saveState();
  return { has_profile: Boolean(user.adult_confirmed_at), token: `sample-${user.id}` };
}, true);
on('POST', '/auth/logout', () => null);
on('POST', '/auth/logout-everywhere', () => null);

// ---------------------------------------------------------------- Profile

const profileOf = (user: StoredUser): Profile => ({ ...user, name: user.name ?? '', username: user.username ?? '' });
function claimUsername(username: string | undefined, me: string): void {
  if (username && state().users.some((user) => user.username === username && user.id !== me)) throw new AppError('username_taken');
}
type ProfileChange = Partial<Pick<Profile, 'name' | 'username' | 'weight_unit' | 'length_unit' | 'plate_colour' | 'goal' | 'time_zone' | 'hide_weight' | 'hide_calories' | 'hide_body_photos'>>;

on('GET', '/users/me', ({ user }) => profileOf(user));
on<ProfileChange & { adult: true }>('POST', '/users/me', ({ user, body: { adult: _adult, ...profile } }) => {
  claimUsername(profile.username, user.id);
  Object.assign(user, profile, { adult_confirmed_at: now() });
  return profileOf(user);
});
on<ProfileChange & { ai_consent?: boolean }>('PATCH', '/users/me', ({ user, body: { ai_consent, ...change } }) => {
  claimUsername(change.username, user.id);
  Object.assign(user, change, ai_consent === undefined ? {} : { ai_consent_at: ai_consent ? now() : null });
  return profileOf(user);
});
on('DELETE', '/users/me', ({ me }) => {
  const data = state();
  for (const session of data.sessions) if (session.members.some((member) => member.user_id === me && member.state === 'joined')) leaveSession(session.id, me);
  for (const [id, photo] of Object.entries(data.photos)) if (photo.owner === me) removePhoto(id);
  const mine = <T extends { user_id: string }>(list: T[]) => list.filter((item) => item.user_id !== me);
  Object.assign(data, {
    users: data.users.filter((user) => user.id !== me), partnerships: data.partnerships.filter(({ a, b }) => a !== me && b !== me), chats: data.chats.filter((chat) => !chat.members.some((member) => member.user_id === me)),
    weights: mine(data.weights), measurements: mine(data.measurements), bodyPhotos: mine(data.bodyPhotos), meals: mine(data.meals), templates: mine(data.templates),
    notices: data.notices.filter((notice) => notice.user_id !== me && notice.actor_id !== me), exercises: data.exercises.filter((exercise) => exercise.owner_id !== me),
    sessions: data.sessions.filter((session) => !session.members.some((member) => member.user_id === me)),
  } satisfies Partial<State>);
  return null;
});
on('GET', '/users/me/export', ({ me, user }) => {
  const data = state();
  const mine = <T extends { user_id: string }>(list: T[]) => list.filter((item) => item.user_id === me);
  return {
    exported_at: now(), profile: profileOf(user), weights: mine(data.weights), measurements: mine(data.measurements), body_photos: mine(data.bodyPhotos), meals: mine(data.meals), saved_workouts: mine(data.templates),
    exercises: data.exercises.filter((exercise) => exercise.owner_id === me),
    workouts: sessionsOf(me, true, 500).map((session) => viewSession(session.id, me)).map((view) => ({ ...view, results: view.results.filter((result) => result.user_id === me) })),
    messages: data.chats.flatMap((chat) => chat.messages.filter((message) => message.sender_id === me && !message.deleted_at).map(({ body, created_at }) => ({ body, created_at }))),
  };
});

// ---------------------------------------------------------------- Partners

function peopleOf(me: string): Partner[] {
  return state().partnerships
    .filter(({ a, b }) => (a === me || b === me) && !isBlocked(a, b))
    .map((item) => {
      const other = item.a === me ? item.b : item.a;
      return { ...personOf(other), status: item.status, requested_by_me: item.requested_by === me, since: item.since, conversation_id: chatBetween(me, other)?.id ?? null };
    })
    .sort((a, b) => b.status.localeCompare(a.status));
}
const chatBetween = (one: string, two: string) => state().chats.find((chat) => [one, two].every((id) => chat.members.some((member) => member.user_id === id)));

export function connect(me: string, other: string): string {
  const before = partnershipOf(me, other);
  if (before) Object.assign(before, { status: 'accepted', since: before.since ?? now() });
  else state().partnerships.push({ a: me, b: other, requested_by: other, status: 'accepted', since: now() });
  let chat = chatBetween(me, other);
  if (!chat) state().chats.push((chat = { id: newId(), members: [me, other].map((user_id) => ({ user_id, last_read_at: now() })), messages: [] }));
  takeBackNotices((notice) => notice.kind === 'partner_request' && [me, other].includes(notice.user_id) && [me, other].includes(notice.actor_id ?? ''));
  notify(other, me, 'partner_accepted', { conversation_id: chat.id });
  saveState();
  tell(`user:${me}`, { event: 'notice' });
  tell(`conversation:${chat.id}`, { event: 'changed' });
  return chat.id;
}

on('GET', '/partners', ({ me }) => peopleOf(me));
on<{ username: string }>('POST', '/partners/requests', ({ me, body }) => {
  const other = state().users.find((user) => user.username === body.username && user.id !== me);
  if (other && !isBlocked(me, other.id)) {
    const before = partnershipOf(me, other.id);
    if (!before) {
      state().partnerships.push({ a: me, b: other.id, requested_by: me, status: 'pending', since: null });
      invited.toPartner(other.id, me);
    } else if (before.status === 'pending' && before.requested_by === other.id) connect(me, other.id);
  }
  return { sent: true };
});
on<{ accept: boolean }>('PATCH', '/partners/requests/:id', ({ me, body, params }) => {
  const other = param({ params });
  const request = partnershipOf(me, other);
  if (request?.status !== 'pending' || request.requested_by !== other) throw new AppError('not_found');
  if (body.accept) return { conversation_id: connect(me, other) };
  state().partnerships = state().partnerships.filter((item) => item !== request);
  takeBackNotices((notice) => notice.user_id === me && notice.actor_id === other && notice.kind === 'partner_request');
  return { conversation_id: null };
});
function disconnect(me: string, other: string): void {
  const partnership = partnershipOf(me, other);
  state().partnerships = state().partnerships.filter((item) => item !== partnership);
  const chat = chatBetween(me, other);
  if (chat) tell(`conversation:${chat.id}`, { event: 'changed' });
}
on('GET', '/partners/blocks', ({ me }) => state().blocks.filter((block) => block.blocker === me).map(({ blocked }) => { const { id, name, username } = personOf(blocked); return { id, name, username }; }));
on<{ user_id: string }>('POST', '/partners/blocks', ({ me, body: { user_id: other } }) => {
  personOf(other);
  for (const session of state().sessions) {
    if (![me, other].every((id) => session.members.some((member) => member.user_id === id))) continue;
    session.members = session.members.filter((member) => member.state !== 'invited');
    if (session.status !== 'finished') {
      for (const member of session.members) member.finished_at ??= now();
      Object.assign(session, { status: 'finished', finished_at: now(), invite_token: null, rest_ends_at: null });
    }
    changed(session);
  }
  state().blocks.push({ blocker: me, blocked: other });
  takeBackNotices((notice) => [me, other].includes(notice.user_id) && [me, other].includes(notice.actor_id ?? ''));
  disconnect(me, other);
  return null;
});
on('DELETE', '/partners/blocks/:id', ({ me, params }) => {
  state().blocks = state().blocks.filter((block) => !(block.blocker === me && block.blocked === params[0]));
  return null;
});
on<{ user_id: string }>('POST', '/partners/reports', ({ body }) => {
  personOf(body.user_id);
  return { sent: true };
});
on('GET', '/partners/invite-link', ({ me }) => ({ token: (state().invites[me] ??= newId()) }));
on('POST', '/partners/invite-link', ({ me }) => ({ token: (state().invites[me] = newId()) }));
const ownerOf = (token: string, me: string) => {
  const owner = Object.entries(state().invites).find(([, value]) => value === token)?.[0];
  return owner && owner !== me && !isBlocked(owner, me) ? personOf(owner) : null;
};
on('GET', '/partners/invites/:token', ({ me, params }) => ownerOf(param({ params }), me));
on('POST', '/partners/invites/:token/accept', ({ me, params }) => {
  const owner = ownerOf(param({ params }), me);
  if (!owner) throw new AppError('not_found');
  return { conversation_id: connect(me, owner.id) };
});
on('DELETE', '/partners/:id', ({ me, params }) => {
  disconnect(me, param({ params }));
  return null;
});

// ---------------------------------------------------------------- Notices and the first screen

const noticesOf = (me: string) => state().notices
  .filter((notice) => notice.user_id === me && !(notice.actor_id && isBlocked(me, notice.actor_id)))
  .map(({ user_id: _user, actor_id, ...notice }) => ({ ...notice, session_name: state().sessions.find((session) => session.id === notice.session_id)?.name ?? null, actor: actor_id ? personOf(actor_id) : null }))
  .sort((a, b) => b.created_at.localeCompare(a.created_at));
on('GET', '/notifications', ({ me }) => noticesOf(me));
on<{ ids: string[] }>('PATCH', '/notifications/read', ({ me, body }) => {
  for (const notice of state().notices) if (notice.user_id === me && body.ids.includes(notice.id)) notice.read_at ??= now();
  return null;
});

const newest = <T extends { measured_at: string; created_at: string }>(list: T[]) => [...list].sort((a, b) => b.measured_at.localeCompare(a.measured_at) || b.created_at.localeCompare(a.created_at));
const weightsOf = (me: string) => newest(state().weights.filter((entry) => entry.user_id === me));
function mealsOf(user: StoredUser, from: string, days: number): Meal[] {
  const [start, end] = [startOfDayIn(from, user.time_zone).toISOString(), startOfDayIn(addDays(from, days), user.time_zone).toISOString()];
  return state().meals.filter((meal) => meal.user_id === user.id && meal.eaten_at >= start && meal.eaten_at < end).sort((a, b) => a.eaten_at.localeCompare(b.eaten_at));
}
on('GET', '/dashboard', ({ me, user }) => {
  const today = dayIn(new Date(), user.time_zone);
  const since = startOfDayIn(addDays(today, -92), user.time_zone).toISOString();
  const all = weightsOf(me);
  const recent = all.filter((entry) => entry.measured_at >= since);
  return { today, open: sessionsOf(me, false, 30), finished: sessionsOf(me, true, 60), meals: mealsOf(user, today, 1), weights: recent.length ? recent : all.slice(0, 1), people: peopleOf(me), notices: noticesOf(me) };
});

// ---------------------------------------------------------------- Progress

function ownIndex<T extends { id: string; user_id: string }>(list: T[], id: string, me: string): number {
  const index = list.findIndex((item) => item.id === id && item.user_id === me);
  if (index < 0) throw new AppError('not_found');
  return index;
}
type NewWeight = Pick<WeightEntry, 'weight_kg' | 'source' | 'note' | 'measured_at'>;
on('GET', '/progress/weights', ({ me }) => weightsOf(me));
on<NewWeight>('POST', '/progress/weights', ({ me, body }) => {
  const entry = { ...body, id: newId(), user_id: me, created_at: now() };
  state().weights.push(entry);
  return entry;
});
on('POST', '/progress/weights/scan', ({ me, user, photo }) => {
  const remaining = useAi(user, me);
  if (!photo) throw new AppError('photo_invalid');
  return { reading: { found: true, value: 72.4, unit: 'kg' }, remaining };
});
on<Partial<NewWeight>>('PATCH', '/progress/weights/:id', ({ me, body, params }) => {
  const list = state().weights;
  const entry = list[ownIndex(list, param({ params }), me)];
  return Object.assign(entry ?? {}, body);
});
on('DELETE', '/progress/weights/:id', ({ me, params }) => {
  const list = state().weights;
  list.splice(ownIndex(list, param({ params }), me), 1);
  return null;
});
type NewMeasurement = Omit<Measurement, 'id' | 'created_at'>;
on('GET', '/progress/measurements', ({ me }) => newest(state().measurements.filter((entry) => entry.user_id === me)));
on<NewMeasurement>('POST', '/progress/measurements', ({ me, body }) => {
  const entry = { ...body, id: newId(), user_id: me, created_at: now() };
  state().measurements.push(entry);
  return entry;
});
on<NewMeasurement>('PATCH', '/progress/measurements/:id', ({ me, body, params }) => {
  const list = state().measurements;
  return Object.assign(list[ownIndex(list, param({ params }), me)] ?? {}, body);
});
on('DELETE', '/progress/measurements/:id', ({ me, params }) => {
  const list = state().measurements;
  list.splice(ownIndex(list, param({ params }), me), 1);
  return null;
});
on('GET', '/progress/body-photos', ({ me }) => state().bodyPhotos
  .filter((entry) => entry.user_id === me)
  .flatMap((entry) => { const photo = state().photos[entry.photo_id]; return photo ? [{ ...entry, width: photo.width, height: photo.height }] : []; })
  .sort((a, b) => b.taken_at.localeCompare(a.taken_at)));
on<{ note: string | null }>('PATCH', '/progress/body-photos/:id', ({ me, body, params }) => {
  const list = state().bodyPhotos;
  Object.assign(list[ownIndex(list, param({ params }), me)] ?? {}, { note: body.note || null });
  return null;
});
on('DELETE', '/progress/body-photos/:id', ({ me, params }) => {
  const list = state().bodyPhotos;
  const [entry] = list.splice(ownIndex(list, param({ params }), me), 1);
  if (entry) removePhoto(entry.photo_id);
  return null;
});

// ---------------------------------------------------------------- Exercises and saved workouts

const visibleExercises = (me: string) => [...libraryExercises, ...state().exercises.filter((exercise) => exercise.owner_id === me)].sort((a, b) => a.name.localeCompare(b.name));
const nameTaken = (name: string, me: string, except?: string) => state().exercises.some((exercise) => exercise.owner_id === me && exercise.id !== except && exercise.name.toLowerCase() === name.trim().toLowerCase());
type NewExercise = Omit<Exercise, 'id' | 'owner_id'>;
on('GET', '/exercises', ({ me }) => visibleExercises(me));
on<NewExercise>('POST', '/exercises', ({ me, body }) => {
  if (nameTaken(body.name, me)) throw new AppError('name_taken');
  const exercise = { ...body, id: newId(), owner_id: me };
  state().exercises.push(exercise);
  return exercise;
});
on<Partial<NewExercise>>('PATCH', '/exercises/:id', ({ me, body, params }) => {
  const exercise = state().exercises.find((item) => item.id === params[0] && item.owner_id === me);
  if (!exercise) throw new AppError('not_found');
  if (body.name && nameTaken(body.name, me, exercise.id)) throw new AppError('name_taken');
  return Object.assign(exercise, body);
});
on('DELETE', '/exercises/:id', ({ me, params }) => {
  state().exercises = state().exercises.filter((item) => !(item.id === params[0] && item.owner_id === me));
  return null;
});

type NewTemplate = { name: string; note: string | null; exercises: ExerciseDraft[] };
const templateExercises = (list: ExerciseDraft[]): Template['template_exercises'] => list.map((item, position) => ({ ...item, id: newId(), position }));
on('GET', '/workouts', ({ me }) => state().templates.filter((item) => item.user_id === me).sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
on<NewTemplate>('POST', '/workouts', ({ me, body: { exercises, ...workout } }) => {
  const saved = { ...workout, id: newId(), user_id: me, updated_at: now(), template_exercises: templateExercises(exercises) };
  state().templates.push(saved);
  return saved;
});
on('GET', '/workouts/history', ({ me, query }) => sessionsOf(me, query.get('finished') !== 'false', Number(query.get('limit') ?? 30)));
on('GET', '/workouts/bests', ({ me }) => [...groupBy(setsOf(me), (set) => set.exercise_id).entries()].map(([exercise_id, sets]) => {
  const bests = bestsOf(sets);
  const [latest] = sets;
  return {
    exercise_id, name: latest?.exercise.name ?? '', kind: latest?.exercise.kind ?? 'reps', muscle_group: latest?.exercise.muscle_group ?? 'full_body', sessions: new Set(sets.map((set) => set.session_id)).size, last_at: latest?.recorded_at ?? now(), ...bests,
    best_weight_reps: Math.max(0, ...sets.filter((set) => set.actual_weight_kg === bests.best_weight_kg).map((set) => set.completed_reps ?? 0)) || null,
  };
}).sort((a, b) => a.name.localeCompare(b.name)));
on('GET', '/workouts/exercises/:id/history', ({ me, params }) => [...groupBy(setsOf(me).filter((set) => set.exercise_id === params[0]), (set) => set.session_id).entries()]
  .map(([session_id, sets]) => ({ session_id, at: sets.at(-1)?.recorded_at ?? now(), ...bestsOf(sets), volume_kg: volumeOf(sets), sets: sets.length }))
  .sort((a, b) => a.at.localeCompare(b.at)));
on<NewTemplate>('PATCH', '/workouts/:id', ({ me, params, body: { exercises, ...workout } }) => {
  const list = state().templates;
  return Object.assign(list[ownIndex(list, param({ params }), me)] ?? {}, workout, { updated_at: now(), template_exercises: templateExercises(exercises) });
});
on('DELETE', '/workouts/:id', ({ me, params }) => {
  const list = state().templates;
  list.splice(ownIndex(list, param({ params }), me), 1);
  return null;
});

// ---------------------------------------------------------------- Workouts

on<{ name: string; mode: 'solo' | 'live' | 'later'; exercises: ExerciseDraft[] }>('POST', '/sessions', ({ me, body }) => {
  const session = createSession(me, body);
  if (session.mode !== 'solo') invited.toLobby(session.id, me);
  return { id: session.id };
});
const byLink = (token: string) => state().sessions.find((session) => session.invite_token === token && session.status !== 'finished');
on('GET', '/sessions/invites/:token', ({ me, params }) => {
  const session = byLink(param({ params }));
  if (!session || session.members.some((member) => isBlocked(me, member.user_id))) return null;
  return { id: session.id, name: session.name, mode: session.mode, lead: session.lead_id ? personOf(session.lead_id) : null, exercise_count: session.exercises.filter((item) => !item.removed_at).length, already_in: session.members.some((member) => member.user_id === me && member.state === 'joined') };
});
on('POST', '/sessions/invites/:token/join', ({ me, params }) => {
  const session = byLink(param({ params }));
  if (!session) throw new AppError('not_found');
  join(session, me);
  return { id: session.id };
});

function exerciseToChange(id: string, me: string) {
  const session = sessionOfExercise(id);
  sessionFor(session.id, me);
  assertOpen(session);
  const exercise = session.exercises.find((item) => item.id === id);
  if (!exercise) throw new AppError('not_found');
  if (!(session.partner_can_add && exercise.added_by === me)) assertLead(session, me);
  return { session, exercise };
}
on<Partial<ExerciseDraft>>('PATCH', '/sessions/exercises/:id', ({ me, params, body }) => {
  const { session, exercise } = exerciseToChange(param({ params }), me);
  Object.assign(exercise, body);
  changed(session);
  return null;
});
on('DELETE', '/sessions/exercises/:id', ({ me, params }) => {
  const { session, exercise } = exerciseToChange(param({ params }), me);
  exercise.removed_at ??= now();
  changed(session);
  return null;
});
function noteFor(exerciseId: string, me: string) {
  const session = sessionOfExercise(exerciseId);
  sessionFor(session.id, me);
  let note = session.notes.find((item) => item.session_exercise_id === exerciseId && item.user_id === me);
  if (!note) session.notes.push((note = { session_exercise_id: exerciseId, user_id: me, note: null, photo_id: null }));
  return { session, note };
}
on<{ note: string | null }>('PATCH', '/sessions/exercises/:id/note', ({ me, params, body }) => {
  const { session, note } = noteFor(param({ params }), me);
  note.note = body.note || null;
  changed(session);
  return null;
});
on<SentSet>('PUT', '/sessions/exercises/:id/sets/:number', ({ me, params, body }) => saveSet(param({ params }), Number(param({ params }, 1)), me, body));
on('DELETE', '/sessions/exercises/:id/sets/:number', ({ me, params, query }) => {
  const session = sessionOfExercise(param({ params }));
  const before = session.results.length;
  session.results = session.results.filter((result) => !(result.user_id === me && result.session_exercise_id === params[0] && result.set_number === Number(params[1]) && result.recorded_at <= (query.get('recorded_at') ?? now())));
  if (session.results.length !== before) changed(session);
  return null;
});
on('GET', '/sessions/:id', ({ me, params }) => viewSession(param({ params }), me));
/** An address about one open workout that this person takes part in. */
function onOpen<B>(method: Method, path: string, act: (session: ReturnType<typeof sessionFor>, ask: Ask<B>) => void): void {
  on<B>(method, `/sessions/:id${path}`, (ask) => {
    const session = sessionFor(param(ask), ask.me);
    assertOpen(session);
    act(session, ask);
    changed(session);
    return null;
  });
}
onOpen<{ partner_can_add: boolean }>('PATCH', '', (session, { me, body }) => {
  assertLead(session, me);
  session.partner_can_add = body.partner_can_add;
});
onOpen<{ user_id: string }>('POST', '/invites', (session, { me, body }) => {
  assertLead(session, me);
  if (!arePartners(me, body.user_id)) throw new AppError('not_partners');
  if (session.members.some((member) => member.user_id === body.user_id)) return;
  if (session.members.length >= 2) throw new AppError('session_full');
  session.members.push({ user_id: body.user_id, state: 'invited', joined_at: null, started_at: null, finished_at: null, note: null, photo_id: null });
  invited.toSession(session.id, body.user_id);
});
onOpen('DELETE', '/invites', (session, { me }) => {
  assertLead(session, me);
  session.members = session.members.filter((member) => member.state !== 'invited');
});
on<{ accept: boolean }>('PATCH', '/sessions/:id/invites', ({ me, params, body }) => {
  const session = sessionFor(param({ params }), me, ['invited', 'left']);
  if (body.accept) {
    join(session, me);
    invited.joined(session.id);
  } else {
    session.members = session.members.filter((member) => !(member.user_id === me && member.state === 'invited'));
    takeBackNotices((notice) => notice.session_id === session.id && notice.user_id === me);
    changed(session);
  }
  return null;
});
onOpen('POST', '/start', (session, { me }) => startMembers(session, me));
on('POST', '/sessions/:id/finish', ({ me, params }) => { finishSession(param({ params }), me); return null; });
on('POST', '/sessions/:id/leave', ({ me, params }) => { leaveSession(param({ params }), me); return null; });
onOpen('POST', '/pass-lead', (session, { me }) => {
  assertLead(session, me);
  if (!handOverLead(session, me)) throw new AppError('no_partner');
});
onOpen<{ seconds: number }>('POST', '/rest', (session, { body }) => {
  session.rest_seconds = body.seconds;
  session.rest_ends_at = new Date(Date.now() + body.seconds * 1000).toISOString();
});
onOpen('DELETE', '/rest', (session) => { session.rest_ends_at = null; });
on<{ note: string | null }>('PATCH', '/sessions/:id/note', ({ me, params, body }) => {
  const mine = sessionFor(param({ params }), me, ['joined', 'left']).members.find((member) => member.user_id === me);
  if (mine) mine.note = body.note || null;
  return null;
});
onOpen<ExerciseDraft & { id?: string }>('POST', '/exercises', (session, { me, body }) => {
  if (!session.partner_can_add) assertLead(session, me);
  insertExercise(session, me, body);
});
/** The sets of someone in the same exercises, without this workout. */
function setsElsewhere(id: string, me: string) {
  const wanted = new Set(sessionFor(id, me).exercises.map((exercise) => exercise.exercise_id));
  return groupBy(setsOf(me).filter((set) => set.session_id !== id && wanted.has(set.exercise_id)), (set) => set.exercise_id);
}
on('GET', '/sessions/:id/last-time', ({ me, params }) => [...setsElsewhere(param({ params }), me).values()].flatMap((sets) => sets
  .filter((set) => set.session_id === sets[0]?.session_id)
  .map((set) => ({ exercise_id: set.exercise_id, set_number: set.set_number, reps: set.completed_reps, seconds: set.completed_seconds, weight_kg: set.actual_weight_kg }))
  .sort((a, b) => a.set_number - b.set_number)));
on('GET', '/sessions/:id/bests-before', ({ me, params }) => [...setsElsewhere(param({ params }), me).entries()].map(([exercise_id, sets]) => ({
  exercise_id, ...bestsOf(sets), best_volume_kg: Math.max(0, ...sets.map((set) => (set.completed_reps ?? 0) * (set.actual_weight_kg ?? 0))),
})));

// ---------------------------------------------------------------- Chat

function chatFor(id: string, me: string): { chat: StoredChat; other: string | null } {
  const chat = state().chats.find((item) => item.id === id && item.members.some((member) => member.user_id === me));
  const other = chat?.members.find((member) => member.user_id !== me)?.user_id ?? null;
  if (!chat || (other && isBlocked(me, other))) throw new AppError('not_found');
  return { chat, other };
}
function viewMessage(message: StoredChat['messages'][number], me: string): ChatMessage {
  const { attachment, ...rest } = message;
  if (!attachment || message.deleted_at) return { ...rest, attachment: null };
  const photo = attachment.photo_id ? state().photos[attachment.photo_id] : undefined;
  const reply = state().sessions.find((session) => session.id === attachment.reply_session_id);
  return {
    ...rest,
    attachment: {
      kind: attachment.kind, photo_id: attachment.photo_id, width: photo?.width ?? null, height: photo?.height ?? null, card: attachment.card,
      reply: reply ? { user_id: reply.created_by, status: reply.status, session_id: reply.created_by === me ? reply.id : null, exercises: cardExercises(reply.id, reply.created_by) } : null,
    },
  };
}
const cardExercises = (sessionId: string, owner: string) => {
  const session = state().sessions.find((item) => item.id === sessionId);
  return (session?.exercises ?? []).filter((exercise) => !exercise.removed_at).map(({ id, exercise_id, name, kind, muscle_group, target_sets, target_reps, target_seconds, target_weight_kg }) => ({
    exercise_id, name, kind, muscle_group, target_sets, target_reps, target_seconds, target_weight_kg,
    results: (session?.results ?? []).filter((result) => result.session_exercise_id === id && result.user_id === owner),
  }));
};
const chatsOf = (me: string): Chat[] => state().chats
  .flatMap((chat) => {
    const mine = chat.members.find((member) => member.user_id === me);
    const other = chat.members.find((member) => member.user_id !== me);
    if (!mine || (other && isBlocked(me, other.user_id))) return [];
    const last = chat.messages.at(-1);
    return [{
      id: chat.id, last_message_at: last?.created_at ?? null, other: other ? personOf(other.user_id) : null, other_last_read_at: other?.last_read_at ?? null, can_send: Boolean(other && arePartners(me, other.user_id)),
      last: last ? { kind: last.kind, body: last.body?.slice(0, 80) ?? null, sender_id: last.sender_id, deleted: last.deleted_at !== null } : null,
      unread: chat.messages.filter((message) => message.sender_id !== me && !message.deleted_at && message.created_at > mine.last_read_at).length,
    }];
  })
  .sort((a, b) => (b.last_message_at ?? '').localeCompare(a.last_message_at ?? ''));

/** Adds a message. A message that is sent twice is stored once. */
export function addMessage(chatId: string, message: Pick<StoredChat['messages'][number], 'id' | 'sender_id' | 'kind' | 'body' | 'attachment'>): void {
  const { chat, other } = chatFor(chatId, message.sender_id);
  if (chat.messages.some((item) => item.id === message.id)) return;
  if (!other || !arePartners(message.sender_id, other)) throw new AppError('not_partners');
  const time = now();
  chat.messages.push({ ...message, created_at: time, deleted_at: null });
  for (const member of chat.members) if (member.user_id === message.sender_id) member.last_read_at = time;
  saveState();
  tell(`conversation:${chatId}`, { event: 'changed' });
  tell(`user:${other}`, { event: 'chat' });
}
export function readChat(chatId: string, me: string): void {
  const mine = chatFor(chatId, me).chat.members.find((member) => member.user_id === me);
  if (mine) mine.last_read_at = now();
  saveState();
  tell(`conversation:${chatId}`, { event: 'read' });
}
/** Opens the same workout for the receiver of a card. Asking again opens the same one. */
export function didItToo(messageId: string, me: string): string {
  for (const chat of state().chats) {
    const message = chat.messages.find((item) => item.id === messageId);
    if (!message?.attachment?.card || message.deleted_at || message.sender_id === me || !chat.members.some((member) => member.user_id === me)) continue;
    const { attachment } = message;
    if (attachment.reply_session_id) return attachment.reply_session_id;
    const exercises = (attachment.card?.exercises ?? []).map(({ results: _results, ...exercise }) => ({ ...exercise, note: null }));
    attachment.reply_session_id = createSession(me, { name: attachment.card?.name ?? 'Workout', mode: 'solo', exercises, source_message_id: messageId }).id;
    tell(`conversation:${chat.id}`, { event: 'changed' });
    return attachment.reply_session_id;
  }
  throw new AppError('not_found');
}

giveHands({ addMessage, connect, didItToo, readChat });

on('GET', '/messages/chats', ({ me }) => chatsOf(me));
on('GET', '/messages/chats/:id', ({ me, params, query }) => {
  const before = query.get('before');
  return chatFor(param({ params }), me).chat.messages.filter((message) => !before || message.created_at < before).toReversed().slice(0, Number(query.get('limit') ?? 30)).map((message) => viewMessage(message, me));
});
on<{ id: string; text: string }>('POST', '/messages/chats/:id', ({ me, params, body }) => {
  addMessage(param({ params }), { id: body.id, sender_id: me, kind: 'text', body: body.text, attachment: null });
  wroteTo(param({ params }), me, { id: body.id, kind: 'text' });
  return { id: body.id };
});
on<{ id: string; session_id: string }>('POST', '/messages/chats/:id/workouts', ({ me, params, body }) => {
  const session = state().sessions.find((item) => item.id === body.session_id);
  const mine = session?.members.find((member) => member.user_id === me && member.finished_at);
  if (!session || !mine) throw new AppError('not_found');
  const card = { name: session.name, finished_at: mine.finished_at, exercises: cardExercises(session.id, me) };
  addMessage(param({ params }), { id: body.id, sender_id: me, kind: 'workout', body: null, attachment: { kind: 'workout', photo_id: null, reply_session_id: null, card } });
  wroteTo(param({ params }), me, { id: body.id, kind: 'workout' });
  return { id: body.id };
});
on('POST', '/messages/chats/:id/read', ({ me, params }) => { readChat(param({ params }), me); return null; });
on('POST', '/messages/:id/did-it-too', ({ me, params }) => ({ session_id: didItToo(param({ params }), me) }));
on('DELETE', '/messages/:id', ({ me, params }) => {
  for (const chat of state().chats) {
    const message = chat.messages.find((item) => item.id === params[0] && item.sender_id === me);
    if (!message) continue;
    if (message.attachment?.photo_id) removePhoto(message.attachment.photo_id);
    Object.assign(message, { deleted_at: now(), body: null, attachment: null });
    tell(`conversation:${chat.id}`, { event: 'changed' });
    return null;
  }
  throw new AppError('not_found');
});

// ---------------------------------------------------------------- Food

const aiDay = (me: string) => `${me}:${now().slice(0, 10)}`;
const aiLeft = (me: string) => Math.max(0, dailyAi - (state().aiUsed[aiDay(me)] ?? 0));
function useAi(user: StoredUser, me: string): number {
  if (!user.ai_consent_at) throw new AppError('ai_consent');
  if (!aiLeft(me)) throw new AppError('ai_limit');
  state().aiUsed[aiDay(me)] = (state().aiUsed[aiDay(me)] ?? 0) + 1;
  return aiLeft(me);
}
on('GET', '/food/meals', ({ user, query }) => mealsOf(user, query.get('from') ?? '', Number(query.get('days') ?? 1)));
on('GET', '/food/meals/:id', ({ me, params }) => {
  const list = state().meals;
  return list[ownIndex(list, param({ params }), me)];
});
type SentMeal = Pick<Meal, 'name' | 'slot' | 'eaten_at' | 'is_favourite' | 'estimated_by_ai'> & { items: MealItem[] };
on<SentMeal>('PUT', '/food/meals/:id', ({ me, params, body: { items, ...meal } }) => {
  const id = param({ params });
  const meal_items = items.map((item, position) => ({ ...item, id: newId(), position }));
  const before = state().meals.find((item) => item.id === id);
  if (before && before.user_id !== me) throw new AppError('not_found');
  if (before) Object.assign(before, meal, { estimated_by_ai: before.estimated_by_ai, meal_items });
  else state().meals.push({ ...meal, id, user_id: me, photo_id: null, meal_items });
  return { id };
});
on('DELETE', '/food/meals/:id', ({ me, params }) => {
  const list = state().meals;
  const [meal] = list.splice(ownIndex(list, param({ params }), me), 1);
  if (meal?.photo_id) removePhoto(meal.photo_id);
  return null;
});
on('GET', '/food/ideas', ({ me }) => {
  const mine = state().meals.filter((meal) => meal.user_id === me).sort((a, b) => b.eaten_at.localeCompare(a.eaten_at));
  const seen = new Set<string>();
  const once = (list: Meal[]) => list.filter(({ name }) => (seen.has(name.toLowerCase()) ? false : Boolean(seen.add(name.toLowerCase()))));
  return { favourites: once(mine.filter((meal) => meal.is_favourite)), recent: once(mine).slice(0, 8) };
});
on('GET', '/food/ai-left', ({ me }) => ({ remaining: aiLeft(me), sample: true }));
on<{ text: string; option?: string }>('POST', '/food/estimate', ({ me, user, body, photo }) => {
  if (!body.text && !photo) throw new AppError('invalid');
  const remaining = useAi(user, me);
  const meal = sampleEstimate({ text: body.text, photo: Boolean(photo), answer: body.option ?? null });
  return { meal: { ...meal, foods: meal.foods.map(cleanAiFood) }, remaining };
});

// ---------------------------------------------------------------- Photos

function removePhoto(id: string): void {
  const data = state();
  const photo = data.photos[id];
  if (photo) dropFile(photo.file);
  delete data.photos[id];
  for (const user of data.users) if (user.avatar_id === id) user.avatar_id = null;
}
type PhotoPlace = { purpose: 'avatar' } | { purpose: 'body'; pose: Pose; note?: string | null } | { purpose: 'meal'; meal_id: string } | { purpose: 'session'; session_id: string } | { purpose: 'exercise'; session_exercise_id: string } | { purpose: 'chat'; conversation_id: string; message_id: string; text?: string };
on<PhotoPlace>('POST', '/photos', ({ me, user, body, photo }) => {
  if (!photo) throw new AppError('photo_invalid');
  const id = newId();
  const data = state();
  const { width, height } = photo;
  data.photos[id] = { file: photo.uri.startsWith('sample:') ? photo.uri : keepFile(photo.uri), width, height, owner: me };
  const replace = (old: string | null | undefined) => { if (old) removePhoto(old); };
  if (body.purpose === 'avatar') {
    replace(user.avatar_id);
    user.avatar_id = id;
  } else if (body.purpose === 'body') data.bodyPhotos.push({ id: newId(), user_id: me, photo_id: id, pose: body.pose, note: body.note ?? null, taken_at: now() });
  else if (body.purpose === 'meal') {
    const meal = data.meals[ownIndex(data.meals, body.meal_id, me)];
    replace(meal?.photo_id);
    if (meal) meal.photo_id = id;
  } else if (body.purpose === 'session') {
    const mine = sessionFor(body.session_id, me, ['joined', 'left']).members.find((member) => member.user_id === me);
    replace(mine?.photo_id);
    if (mine) mine.photo_id = id;
  } else if (body.purpose === 'exercise') {
    const { session, note } = noteFor(body.session_exercise_id, me);
    replace(note.photo_id);
    note.photo_id = id;
    changed(session);
  } else {
    addMessage(body.conversation_id, { id: body.message_id, sender_id: me, kind: 'photo', body: body.text || null, attachment: { kind: 'photo', photo_id: id, card: null, reply_session_id: null } });
    wroteTo(body.conversation_id, me, { id: body.message_id, kind: 'photo' });
  }
  return { id, width, height };
});

// ---------------------------------------------------------------- Answering

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** A short wait, so that loading states are real. Tests set it to nothing. */
export const sampleDelay = { ms: 180 };
let resumed = false;

export async function answerFromSamples(method: Method, address: string, { body, photo }: { body?: Record<string, unknown>; photo?: PhotoFile | null }, token: string | null): Promise<unknown> {
  if (sampleDelay.ms) await pause(sampleDelay.ms);
  const [path = '', search = ''] = address.split('?');
  const route = routes.find((item) => item.method === method && item.pattern.test(path));
  if (!route) throw new AppError('not_found');
  const me = token?.replace(/^sample-/, '') ?? '';
  const user = state().users.find((item) => item.id === me);
  if (!route.open && !user) throw new AppError('not_signed_in');
  if (user && !resumed) {
    resumed = true;
    resumePartners(me);
  }
  // `Handler` hides the type of each body. The functions in `services/` are the only senders, and they are typed.
  const ask = { me, user, params: path.match(route.pattern)?.slice(1) ?? [], query: new URLSearchParams(search), body: body ?? {}, photo: photo ?? null } as unknown as Ask<never>;
  const answer = route.handler(ask);
  if (method !== 'GET') saveState();
  // A real answer is a copy. Without this, a screen could hold on to the server's own data.
  return answer === undefined ? null : (JSON.parse(JSON.stringify(answer)) as unknown);
}
