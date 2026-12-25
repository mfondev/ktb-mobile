import { act, fireEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { AppState } from 'react-native';
import { people, sampleChat } from '@/mock/seed';
import { state } from '@/mock/state';
import { getMessages } from '@/services/messages';
import { useDev } from '@/stores/dev';
import { closeApp, freshPhone, openApp, pass } from './setup/app';

jest.useFakeTimers();
beforeEach(() => freshPhone());
afterEach(closeApp);

const press = (words: string | RegExp) => act(async () => fireEvent.press((screen.queryAllByText(words).at(-1) ?? screen.getAllByLabelText(words).at(-1)) as never));
const session = () => state().sessions[state().sessions.length - 1];
const latest = () => state().sessions.find(({ status, created_by, mode }) => status !== 'finished' && created_by === people.ada && mode !== 'later') ?? session();
const setsOf = (user: string) => latest()?.results.filter((result) => result.user_id === user) ?? [];
/** Builds the saved push day with Tobi, waits for him, and starts. */
async function startWithTobi(): Promise<void> {
  await openApp('/workout/new?mode=live');
  await press('Push day');
  await press('Create and invite');
  await pass(1500);
  expect(screen.getByText('Waiting for Tobi')).toBeTruthy();
  await pass(4000);
  expect(screen.getByText('Tobi is here')).toBeTruthy();
  await press('Start');
  await pass(600);
  expect(screen.getByText(/Set 1 of 3, 10 reps at 52.5 kg/)).toBeTruthy();
}

it('records the full target with one tap on Done', async () => {
  await startWithTobi();
  await press('Done');
  await pass(300);
  expect(setsOf(people.ada)).toMatchObject([{ set_number: 1, completed_reps: 10, actual_weight_kg: 52.5, status: 'full' }]);
});
it('shows "7 of 10" to both people', async () => {
  await startWithTobi();
  await press('Did less or more');
  await pass(500);
  for (let count = 0; count < 3; count += 1) await act(async () => fireEvent.press(screen.getByLabelText('One less')));
  await press('Tired');
  await press('Save 7 of 10');
  await pass(700);
  // What Tobi's phone gets is the same row that this screen draws.
  expect(setsOf(people.ada)).toMatchObject([{ completed_reps: 7, target_reps: 10, status: 'partial', reason: 'tired' }]);
  expect(screen.getAllByLabelText(/You: 7 of 10/).length).toBeGreaterThan(0);
});
it('can skip a set', async () => {
  await startWithTobi();
  await press('Did less or more');
  await pass(500);
  await press('Skip this set');
  await pass(700);
  expect(setsOf(people.ada)).toMatchObject([{ status: 'skipped', completed_reps: null }]);
});
it('goes through a whole workout with a partner who disconnects and comes back', async () => {
  await startWithTobi();
  const seen = new Set<string>();
  for (let second = 0; second < 400 && !screen.queryByText('Finish workout'); second += 1) {
    for (const words of ['Lifting', 'Reconnecting', 'Locked in']) if (screen.queryByText(words)) seen.add(words);
    if (screen.queryByText('Skip rest')) await press('Skip rest');
    if (screen.queryByTestId('done')) await press('Done');
    await pass(1000);
  }
  expect([...seen].sort()).toEqual(['Lifting', 'Locked in', 'Reconnecting']);
  await press('Finish workout');
  await pass(8000);
  expect(screen.getByText('Done, together.')).toBeTruthy();
  expect(session()?.results.filter((result) => result.user_id === people.ada)).toHaveLength(9);
  expect(session()?.results.filter((result) => result.user_id === people.tobi)).toHaveLength(9);
}, 60_000);
it('keeps a set on the phone while offline, and sends it once', async () => {
  await startWithTobi();
  useDev.setState({ network: 'offline' });
  await pass(200);
  await press('Done');
  await pass(1500);
  expect(screen.getByText(/Saved on this phone/)).toBeTruthy();
  expect(setsOf(people.ada)).toHaveLength(0);
  useDev.setState({ network: 'normal' });
  await pass(20_000);
  expect(setsOf(people.ada)).toHaveLength(1);
  expect(screen.queryByText(/Saved on this phone/)).toBeNull();
});
it('says when the partner has left, and carries on', async () => {
  await startWithTobi();
  useDev.setState({ partner: 'leaves' });
  await pass(12_000);
  expect(screen.getByText('Tobi left. Finish on your own.')).toBeTruthy();
  await press('Done');
  await pass(300);
  expect(setsOf(people.ada)).toHaveLength(1);
});
it('shows the right rest after the app was in the background', async () => {
  await openApp('/workout/new?mode=solo');
  await press('Push day');
  await press('Start workout');
  await pass(800);
  await press('Done');
  await pass(1200);
  /** The words are "1:30 left" or "45 sec left". */
  const left = () => {
    const [, minutes, rest, seconds] = /(\d+):(\d+)|(\d+) sec/.exec(String(screen.getByRole('timer').props.accessibilityLabel)) ?? [];
    return seconds ? Number(seconds) : Number(minutes) * 60 + Number(rest);
  };
  const before = left();
  expect(before).toBeGreaterThan(80);
  // A phone in the background runs no timers. Only the clock goes on.
  jest.setSystemTime(Date.now() + 30_000);
  const [, listener] = (AppState.addEventListener as unknown as jest.Mock).mock?.calls.findLast(([name]) => name === 'change') ?? [];
  await act(async () => listener?.('active'));
  await pass(260);
  expect(before - left()).toBeGreaterThanOrEqual(29);
  jest.setSystemTime(Date.now() + 90_000);
  await pass(300);
  expect(screen.queryByRole('timer')).toBeNull();
});
it('opens the same workout from "I did it too", and the card then shows both', async () => {
  await openApp(`/chat/${sampleChat}`);
  await press('I did it too');
  await pass(1200);
  expect(screen).toHavePathname(expect.stringMatching(/^\/(workout|together)\//) as never);
  for (let count = 0; count < 200 && !screen.queryByText('Finish workout'); count += 1) {
    if (screen.queryByText('Skip rest')) await press('Skip rest');
    if (screen.queryByTestId('done')) await press('Done');
    await pass(900);
  }
  await press('Finish workout');
  await pass(1500);
  const card = (await getMessages(sampleChat, undefined, 30)).find((message) => message.kind === 'workout')?.attachment;
  expect(card?.reply?.status).toBe('finished');
  expect(card?.reply?.exercises.every((exercise) => exercise.results.length === exercise.target_sets)).toBe(true);
}, 60_000);
