import { addDays, startOfDayIn, dayIn } from '@/lib/shared';
import type { CardExercise, SetResult } from '@/services/schemas';
import { library } from './library';
import type { State, StoredSession, StoredUser } from './state';

export const people = {
  ada: 'a0000000-0000-4000-8000-000000000001',
  tobi: 'a0000000-0000-4000-8000-000000000002',
  zainab: 'a0000000-0000-4000-8000-000000000003',
};
export const sampleEmail = 'ada@example.com';
export const sampleChat = 'c0000000-0000-4000-8000-000000000001';

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const zone = 'Africa/Lagos';
/** An ID that is the same in every copy of the sample data. */
const fixed = (group: string, number: number) => `${group}0000000-0000-4000-8000-${String(number).padStart(12, '0')}`;

export const libraryExercises = library.map(([name, muscle_group, equipment, kind, instructions], index) => ({ id: fixed('e', index + 1), owner_id: null, name, muscle_group, equipment, kind, instructions }));
export function fromLibrary(name: string) {
  const found = libraryExercises.find((exercise) => exercise.name === name);
  if (!found) throw new Error(`The exercise library has no ${name}`);
  return { exercise_id: found.id, name, kind: found.kind, muscle_group: found.muscle_group };
}

type Food = [name: string, portion: string, kcal: number, protein: number, carbs: number, fat: number];
const items = (seedId: number, foods: Food[]) =>
  foods.map(([name, portion, kcal, protein_g, carbs_g, fat_g], position) => ({
    id: fixed('1', seedId * 10 + position), position, name, portion, kcal, kcal_low: Math.round(kcal * 0.8), kcal_high: Math.round(kcal * 1.25), protein_g, carbs_g, fat_g,
  }));

/** The sample people and everything they have logged, counted back from today. */
export function seed(now = Date.now()): Omit<State, 'version'> {
  const ago = (ms: number) => new Date(now - ms).toISOString();
  const today = dayIn(new Date(now), zone);
  /** A clock time some days ago, and never later than now. */
  const at = (daysAgo: number, clock: number) => new Date(Math.min(now - 20 * minute, startOfDayIn(addDays(today, -daysAgo), zone).getTime() + clock * hour)).toISOString();
  const { ada, tobi, zainab } = people;

  const person = (id: string, name: string, more: Partial<StoredUser>): StoredUser => ({
    id, email: `${name.toLowerCase()}@example.com`, name, username: name.toLowerCase(), weight_unit: 'kg', length_unit: 'cm', adult_confirmed_at: ago(90 * day), goal: null,
    plate_colour: 'red', time_zone: zone, hide_weight: false, hide_calories: false, hide_body_photos: false, ai_consent_at: null, avatar_id: null, created_at: ago(90 * day), ...more,
  });

  let results = 0;
  const together = (index: number, daysAgo: number): StoredSession => {
    const id = fixed('5', index + 1);
    const start = startOfDayIn(addDays(today, -daysAgo), zone).getTime() + 18 * hour;
    const when = (minutes: number) => new Date(start + minutes * minute).toISOString();
    const member = (user_id: string) => ({ user_id, state: 'joined' as const, joined_at: when(0), started_at: when(0), finished_at: when(52), note: null, photo_id: null });
    const plan = ([['Bench press', 45], ['Overhead press', 20], ['Triceps pushdown', 12.5]] as const).map(([name, first], position) => ({
      id: fixed('6', index * 10 + position + 1), ...fromLibrary(name), target_sets: 3, target_reps: 10, target_seconds: null, target_weight_kg: first + index * 1.25, note: null,
      position, instructions: libraryExercises.find((item) => item.name === name)?.instructions ?? '', added_by: ada, removed_at: null, created_at: when(0),
    }));
    const sets = plan.flatMap((exercise) => [1, 2, 3].flatMap((set_number) => [ada, tobi].map((user_id): SetResult => {
      const short = user_id === tobi && set_number === 3;
      results += 1;
      return {
        id: fixed('7', results), client_id: fixed('8', results), user_id, session_exercise_id: exercise.id, set_number, target_reps: 10, target_seconds: null, target_weight_kg: exercise.target_weight_kg,
        completed_reps: short ? 7 : 10, completed_seconds: null, actual_weight_kg: user_id === ada ? exercise.target_weight_kg : exercise.target_weight_kg * 1.4,
        status: short ? 'partial' : 'full', reason: short ? 'tired' : null, note: null, recorded_at: when(exercise.position * 16 + set_number * 4),
      };
    })));
    return {
      id, name: 'Push day', mode: 'live', status: 'finished', lead_id: ada, partner_can_add: false, rest_seconds: 90, rest_ends_at: null, started_at: when(0), finished_at: when(52), created_at: when(0), created_by: ada,
      source_message_id: null, invite_token: null, members: [member(ada), member(tobi)], exercises: plan, results: sets, notes: [],
    };
  };
  const finished = [26, 21, 16, 11, 6, 2].map((daysAgo, index) => together(index, daysAgo));
  const last = finished.at(-1);
  const cardExercises: CardExercise[] = (last?.exercises ?? []).map(({ exercise_id, name, kind, muscle_group, target_sets, target_reps, target_seconds, target_weight_kg, id }) => ({
    exercise_id, name, kind, muscle_group, target_sets, target_reps, target_seconds, target_weight_kg,
    results: (last?.results ?? []).filter((result) => result.session_exercise_id === id && result.user_id === tobi),
  }));

  const pull: StoredSession = {
    id: fixed('5', 90), name: 'Pull day', mode: 'later', status: 'waiting', lead_id: tobi, partner_can_add: true, rest_seconds: 90, rest_ends_at: null, started_at: null, finished_at: null,
    created_at: ago(3 * hour), created_by: tobi, source_message_id: null, invite_token: fixed('9', 90), results: [], notes: [],
    members: [
      { user_id: tobi, state: 'joined', joined_at: ago(3 * hour), started_at: null, finished_at: null, note: null, photo_id: null },
      { user_id: ada, state: 'invited', joined_at: null, started_at: null, finished_at: null, note: null, photo_id: null },
    ],
    exercises: ([['Deadlift', 80], ['Bent-over row', 45], ['Lat pulldown', 40]] as const).map(([name, target_weight_kg], position) => ({
      id: fixed('6', 900 + position), ...fromLibrary(name), target_sets: 3, target_reps: 8, target_seconds: null, target_weight_kg, note: null, position,
      instructions: libraryExercises.find((item) => item.name === name)?.instructions ?? '', added_by: tobi, removed_at: null, created_at: ago(3 * hour),
    })),
  };

  const template = (number: number, name: string, updated: number, plan: [string, number | null, number?][]) => ({
    id: fixed('4', number), user_id: ada, name, note: null, updated_at: ago(updated * day),
    template_exercises: plan.map(([exercise, target_weight_kg, seconds], position) => ({
      id: fixed('4', number * 100 + position), ...fromLibrary(exercise), position, target_sets: 3, target_reps: seconds ? null : 10, target_seconds: seconds ?? null, target_weight_kg, note: null,
    })),
  });

  let mealNumber = 0;
  const meal = (name: string, slot: 'breakfast' | 'lunch' | 'dinner' | 'snack', eaten_at: string, foods: Food[], more: { is_favourite?: boolean; estimated_by_ai?: boolean; photo_id?: string } = {}) => {
    mealNumber += 1;
    return { id: fixed('2', mealNumber), user_id: ada, name, slot, eaten_at, is_favourite: false, estimated_by_ai: false, photo_id: null, ...more, meal_items: items(mealNumber, foods) };
  };

  const photo = (number: number) => fixed('f', number);
  const poses = ['front', 'side', 'back'] as const;
  const message = (number: number, sender_id: string, body: string | null, created: number) => ({ id: fixed('3', number), sender_id, kind: 'text' as const, body, created_at: ago(created), deleted_at: null, attachment: null });

  return {
    users: [
      person(ada, 'Ada', { goal: 'Bench my own weight', ai_consent_at: ago(20 * day) }),
      person(tobi, 'Tobi', { goal: 'Train three times a week', plate_colour: 'blue', weight_unit: 'lb', length_unit: 'in' }),
      person(zainab, 'Zainab', { plate_colour: 'red', time_zone: 'Europe/London' }),
    ],
    partnerships: [
      { a: ada, b: tobi, requested_by: ada, status: 'accepted', since: ago(40 * day) },
      { a: ada, b: zainab, requested_by: zainab, status: 'pending', since: null },
    ],
    blocks: [],
    invites: { [ada]: fixed('9', 1), [tobi]: fixed('9', 2), [zainab]: fixed('9', 3) },
    notices: [
      { id: fixed('b', 1), user_id: ada, actor_id: tobi, kind: 'session_invite', session_id: pull.id, conversation_id: null, created_at: ago(3 * hour), read_at: null },
      { id: fixed('b', 2), user_id: ada, actor_id: zainab, kind: 'partner_request', session_id: null, conversation_id: null, created_at: ago(26 * hour), read_at: null },
    ],
    weights: Array.from({ length: 31 }, (_, index) => {
      const measured_at = at(90 - index * 3, 7.5);
      return { id: fixed('d', index + 1), user_id: ada, weight_kg: Number((68.4 - index * 0.02 + ([0.3, -0.1, 0.1, 0.4, -0.2, 0, -0.3, 0.2, -0.1, 0.1, -0.4][index % 11] ?? 0)).toFixed(1)), source: 'typed' as const, note: index === 30 ? 'Before breakfast' : null, measured_at, created_at: measured_at };
    }).reverse(),
    measurements: Array.from({ length: 5 }, (_, index) => {
      const measured_at = at(80 - index * 20, 8);
      return { id: fixed('d', 100 + index), user_id: ada, waist_cm: Number((76 - index * 0.3).toFixed(1)), chest_cm: Number((92 + index * 0.2).toFixed(1)), hips_cm: 98, arms_cm: Number((28 + index * 0.15).toFixed(1)), thighs_cm: null, neck_cm: null, note: null, measured_at, created_at: measured_at };
    }).reverse(),
    bodyPhotos: [2, 34, 75].flatMap((daysAgo, round) => poses.map((pose, index) => ({ id: fixed('d', 200 + round * 3 + index), user_id: ada, photo_id: photo(10 + round * 3 + index), pose, note: null, taken_at: at(daysAgo, 7) }))),
    photos: {
      ...Object.fromEntries([2, 1, 0].flatMap((step, round) => poses.map((pose, index) => [photo(10 + round * 3 + index), { file: `sample:body-${pose}-${step}`, width: 900, height: 1200, owner: ada }]))),
      [photo(1)]: { file: 'sample:meal-jollof', width: 1200, height: 900, owner: ada },
      [photo(2)]: { file: 'sample:meal-egusi', width: 1200, height: 900, owner: ada },
    },
    meals: [
      meal('Akara and pap', 'breakfast', at(0, 7.75), [['Akara', '4 pieces', 280, 11, 24, 15], ['Pap', '1 cup', 130, 2, 29, 0.5]]),
      meal('Eba with egusi and beef', 'lunch', at(0, 13.25), [['Eba', '1 wrap', 330, 2, 78, 1], ['Egusi soup', '1 serving', 380, 18, 10, 30], ['Beef', '1 piece', 120, 15, 0, 6.5]], { is_favourite: true, estimated_by_ai: true, photo_id: photo(2) }),
      meal('Moi moi', 'breakfast', at(1, 8), [['Moi moi', '2 wraps', 440, 26, 48, 16]]),
      meal('Jollof rice, plantain and chicken', 'lunch', at(1, 13.5), [['Jollof rice', '1 plate', 420, 9, 68, 12], ['Fried plantain', '4 pieces', 240, 2, 36, 10], ['Chicken', '1 piece', 210, 25, 0, 12]], { is_favourite: true, estimated_by_ai: true, photo_id: photo(1) }),
      meal('Suya', 'snack', at(1, 18), [['Suya', '2 sticks', 360, 42, 8, 18]]),
      meal('Beans and dodo', 'dinner', at(1, 20), [['Beans', '1.5 cups', 390, 22.5, 60, 6], ['Fried plantain', '3 pieces', 180, 1.5, 27, 7.5]]),
      meal('Waakye', 'lunch', at(2, 13), [['Waakye', '1 plate', 480, 15, 84, 9], ['Egg', '1 piece', 78, 6, 0.6, 5.5]]),
      meal('Pounded yam and egusi', 'dinner', at(2, 19.5), [['Pounded yam', '1 wrap', 340, 4, 80, 1], ['Egusi soup', '1 serving', 380, 18, 10, 30]]),
      meal('Injera with misir wot', 'dinner', at(3, 19), [['Injera', '2 pieces', 330, 10, 68, 2], ['Misir wot', '1 cup', 300, 16, 38, 10]]),
    ],
    exercises: [{ id: fixed('e', 500), owner_id: ada, name: 'Backyard sled push', muscle_group: 'legs', equipment: 'other', kind: 'time', instructions: 'Low hips and short steps.' }],
    templates: [
      template(1, 'Push day', 2, [['Bench press', 52.5], ['Overhead press', 27.5], ['Triceps pushdown', 20]]),
      template(2, 'Leg day', 4, [['Back squat', 60], ['Romanian deadlift', 50], ['Plank', null, 60]]),
      template(3, 'Short full body', 12, [['Goblet squat', 16], ['Push-up', null], ['Dumbbell row', 14]]),
    ],
    sessions: [pull, ...finished.reverse()],
    chats: [{
      id: sampleChat,
      members: [{ user_id: ada, last_read_at: ago(5 * hour) }, { user_id: tobi, last_read_at: ago(hour) }],
      messages: [
        { ...message(1, tobi, null, 47 * hour), kind: 'workout', attachment: { kind: 'workout', photo_id: null, reply_session_id: null, card: { name: 'Push day', finished_at: last?.finished_at ?? null, exercises: cardExercises } } },
        message(2, tobi, 'Good session. My last set was hard.', 46 * hour),
        message(3, ada, 'You still got 7. Same time on Thursday?', 45 * hour),
        message(4, tobi, 'Thursday works. I left you a pull day to try before then.', 3 * hour),
      ],
    }],
    aiUsed: {},
    codes: {},
  };
}
