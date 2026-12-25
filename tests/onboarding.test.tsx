import { act, fireEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { State } from 'react-native-gesture-handler';
import { AccessibilityInfo } from 'react-native';
import { usePreferences } from '@/stores/preferences';
import { closeApp, freshPhone, openApp, pass } from './setup/app';

jest.useFakeTimers();
beforeEach(() => freshPhone({ loggedIn: false, introSeen: false }));
afterEach(() => {
  jest.restoreAllMocks();
  closeApp();
});

const step = () => screen.getByTestId('intro').props.accessibilityValue.text.slice(0, 6);
async function swipe(by: number): Promise<void> {
  await act(async () => fireGestureHandler(getByGestureTestId('swipe'), [
    { state: State.BEGAN, translationX: 0 }, { state: State.ACTIVE, translationX: 0 }, { translationX: by / 2 }, { translationX: by }, { state: State.END, translationX: by, velocityX: by * 2 },
  ]));
  await pass(2200);
}
const toEnd = async () => { for (let count = 0; count < 4; count += 1) await swipe(-300); };
/** A finger that stays on the screen for a while. */
async function hold(ms: number): Promise<void> {
  const press = getByGestureTestId('hold') as unknown as { handlers: { onStart: (event: object) => void; onFinalize: (event: object, ok: boolean) => void } };
  await act(async () => press.handlers.onStart({}));
  await pass(ms);
  await act(async () => press.handlers.onFinalize({}, true));
}

it('is the first thing that a new person sees', async () => {
  await openApp('/');
  expect(screen).toHavePathname('/onboarding');
  expect(step()).toBe('Step 1');
});
it('goes forwards and back one scene for each swipe', async () => {
  await openApp('/onboarding');
  await swipe(-300);
  expect(step()).toBe('Step 2');
  await swipe(-300);
  expect(step()).toBe('Step 3');
  await swipe(300);
  expect(step()).toBe('Step 2');
});
it('stays where it is after a swipe that was too short', async () => {
  await openApp('/onboarding');
  await act(async () => fireGestureHandler(getByGestureTestId('swipe'), [{ state: State.BEGAN }, { state: State.ACTIVE, translationX: -20 }, { state: State.END, translationX: -30, velocityX: -50 }]));
  await pass(2200);
  expect(step()).toBe('Step 1');
});
it('can be skipped from the first scene', async () => {
  await openApp('/onboarding');
  await act(async () => fireEvent.press(screen.getByText('Skip')));
  await pass(500);
  expect(screen).toHavePathname('/login');
  expect(usePreferences.getState().introSeen).toBe(true);
});
it('lifts the bar after a full hold, and leads to login', async () => {
  await openApp('/onboarding');
  await toEnd();
  expect(step()).toBe('Step 5');
  await hold(2100);
  await pass(1500);
  expect(screen).toHavePathname('/login');
});
it('lets the bar down again when someone lets go early', async () => {
  await openApp('/onboarding');
  await toEnd();
  await hold(700);
  await pass(4000);
  expect(screen).toHavePathname('/onboarding');
  expect(usePreferences.getState().introSeen).toBe(false);
  await hold(2100);
  await pass(1500);
  expect(screen).toHavePathname('/login');
});
it('does nothing on a hold before the last scene', async () => {
  await openApp('/onboarding');
  await hold(2500);
  await pass(1500);
  expect(screen).toHavePathname('/onboarding');
});
it('works with less movement, and without holding', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await openApp('/onboarding');
  await toEnd();
  expect(step()).toBe('Step 5');
  await hold(150);
  await pass(900);
  expect(screen).toHavePathname('/login');
});
it('can be done with a screen reader', async () => {
  await openApp('/onboarding');
  const act1 = (actionName: string) => act(async () => fireEvent(screen.getByTestId('intro'), 'accessibilityAction', { nativeEvent: { actionName } }));
  for (let count = 0; count < 4; count += 1) { await act1('increment'); await pass(2200); }
  await act1('decrement');
  await pass(2200);
  expect(step()).toBe('Step 4');
  await act1('increment');
  await pass(2200);
  await act1('activate');
  await pass(4000);
  expect(screen).toHavePathname('/login');
});
it('is not shown again to someone who comes back', async () => {
  usePreferences.setState({ introSeen: true });
  await openApp('/');
  expect(screen).toHavePathname('/login');
});
it('is not shown to someone who is logged in', async () => {
  freshPhone();
  await openApp('/');
  expect(screen).toHavePathname('/today');
});
it('can be watched again from Settings', async () => {
  freshPhone();
  await openApp('/settings');
  await act(async () => fireEvent.press(screen.getByText('Watch intro again')));
  await pass(600);
  expect(screen).toHavePathname('/onboarding');
  await act(async () => fireEvent.press(screen.getAllByText('Close')[0] as never));
  await pass(600);
  expect(screen).toHavePathname('/settings');
});
