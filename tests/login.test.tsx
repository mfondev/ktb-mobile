import { act, fireEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { redirectSystemPath } from '@/app/+native-intent';
import { people } from '@/mock/seed';
import { state } from '@/mock/state';
import { useDev } from '@/stores/dev';
import { useLogin } from '@/stores/session';
import { closeApp, freshPhone, openApp, pass } from './setup/app';

jest.useFakeTimers();
beforeEach(() => freshPhone({ loggedIn: false }));
afterEach(closeApp);

const press = (words: string | RegExp) => act(async () => fireEvent.press(screen.getAllByText(words).at(-1) as never));
const type = (label: string | RegExp, text: string) => act(async () => fireEvent.changeText(screen.getByLabelText(label), text));
async function askForCode(email: string): Promise<void> {
  await openApp('/login');
  await type('Email', email);
  await press('Email me a code');
  await pass(800);
  expect(screen).toHavePathname('/verify');
}

it('asks for a real email address first', async () => {
  await openApp('/login');
  await type('Email', 'ada');
  await press('Email me a code');
  await pass(300);
  expect(screen).toHavePathname('/login');
});
it('lets someone in with the right code', async () => {
  await askForCode('ada@example.com');
  await type('6-digit code', '123456');
  await pass(1200);
  expect(screen).toHavePathname('/today');
});
it('says when a code is wrong, and lets them try again', async () => {
  await askForCode('ada@example.com');
  await type('6-digit code', '000000');
  await pass(1200);
  expect(screen).toHavePathname('/verify');
  expect(screen.getByText(/That code is wrong/)).toBeTruthy();
  await type('6-digit code', '123456');
  await pass(1200);
  expect(screen).toHavePathname('/today');
});
it('says when a code is too old', async () => {
  await askForCode('ada@example.com');
  await pass(11 * 60_000);
  await type('6-digit code', '123456');
  await pass(1200);
  expect(screen.getByText(/too old/)).toBeTruthy();
  expect(useLogin.getState().token).toBeNull();
});
it('asks a new person for a profile', async () => {
  await askForCode('new@example.com');
  await type('6-digit code', '123456');
  await pass(1200);
  expect(screen).toHavePathname('/welcome');
});
it('sends someone back to login when the login has expired', async () => {
  freshPhone();
  await openApp('/today');
  useDev.setState({ loginExpired: true });
  await act(async () => fireEvent.press(screen.getByLabelText('Settings and profile')));
  await pass(300);
  await press('Pounds');
  await pass(900);
  expect(screen).toHavePathname('/login');
  expect(screen.getByText(/Log in again/)).toBeTruthy();
});
it('leads to login after logging out, wherever that happens', async () => {
  for (const path of ['/today', '/chat', '/progress/weight', '/settings']) {
    freshPhone();
    await openApp(path);
    await act(async () => useLogin.getState().logOut());
    await pass(300);
    expect(screen).toHavePathname('/login');
    expect(screen.getByText('Email me a code')).toBeTruthy();
    await screen.unmount();
    closeApp();
  }
});
it('has a way out of Settings for someone who logs out themselves', async () => {
  freshPhone();
  await openApp('/settings');
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _words, buttons) => buttons?.at(-1)?.onPress?.());
  await press('Log out');
  await pass(600);
  expect(screen).toHavePathname('/login');
  expect(screen.queryByText(/Log in again/)).toBeNull();
});
it('opens an invite after login, when the link came first', async () => {
  // The phone hands every link to this function first.
  await openApp(redirectSystemPath({ path: `ktb://invite/partner/${state().invites[people.zainab] ?? ''}`, initial: true }));
  await pass(300);
  expect(screen).toHavePathname('/login');
  await type('Email', 'ada@example.com');
  await press('Email me a code');
  await pass(800);
  await type('6-digit code', '123456');
  await pass(2500);
  expect(screen.getByText('Train with Zainab?')).toBeTruthy();
});
it('takes a new person through the questions, and back when a username is taken', async () => {
  const next = async (words: string) => { await press(words); await pass(700); };
  await askForCode('kemi@example.com');
  await type('6-digit code', '123456');
  await pass(1200);
  await type('Name', 'Kemi');
  await next('Continue');
  await type('Username', 'tobi');
  await next('Continue');
  await next('Pounds (lb)');
  await next('Continue');
  await next('Skip for now');
  await next('Skip for now');
  await next('Start using KTB');
  expect(screen.getByText('KTB is for people aged 18 or older.')).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByRole('switch')));
  await next('Start using KTB');
  expect(screen.getByText('Pick a username')).toBeTruthy();
  expect(screen.getByText(/taken/)).toBeTruthy();
  await type('Username', 'kemi_lifts');
  for (const words of ['Continue', 'Continue', 'Skip for now', 'Skip for now', 'Start using KTB']) await next(words);
  await pass(800);
  expect(screen).toHavePathname('/today');
  expect(state().users.find((user) => user.username === 'kemi_lifts')).toMatchObject({ name: 'Kemi', weight_unit: 'lb' });
});
