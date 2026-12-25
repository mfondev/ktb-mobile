import { act, fireEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { closeApp, freshPhone, openApp, pass } from './setup/app';
import { screens } from './setup/screens';

jest.useFakeTimers();
beforeEach(() => freshPhone());
afterEach(closeApp);

it.each(screens)('%s opens', async (_name, path, words) => {
  const address = typeof path === 'string' ? path : path();
  await openApp(address);
  expect(screen).toHavePathname(address.replace(/\?.*/, ''));
  expect(screen.getAllByText(words).length).toBeGreaterThan(0);
});

it('has a way out of a screen that a link opened', async () => {
  await openApp('/settings');
  await act(async () => fireEvent.press(screen.getByLabelText('Close')));
  await pass(600);
  expect(screen).toHavePathname('/today');
});
