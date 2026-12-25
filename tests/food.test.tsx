import { act, fireEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { people } from '@/mock/seed';
import { state } from '@/mock/state';
import { closeApp, freshPhone, openApp, pass } from './setup/app';

jest.useFakeTimers();
beforeEach(() => freshPhone());
afterEach(closeApp);

const press = (words: string | RegExp) => act(async () => fireEvent.press(screen.getAllByText(words).at(-1) as never));
const type = (label: string | RegExp, text: string) => act(async () => fireEvent.changeText(screen.getAllByLabelText(label).at(-1) as never, text));

it('adds a described meal, and the day adds up', async () => {
  await openApp('/meal/add');
  await type('What did you eat?', 'Two wraps of eba with egusi soup and beef');
  await press('Estimate calories');
  await pass(1500);
  expect(screen.getByText(/^Likely/)).toBeTruthy();
  const meals = state().meals.length;
  await press('Save meal');
  await pass(800);
  expect(state().meals).toHaveLength(meals + 1);
});
it('changes the total when a food is changed by hand', async () => {
  const meal = state().meals.find((item) => item.user_id === people.ada && item.name.startsWith('Eba'));
  await openApp(`/meal/${meal?.id ?? ''}`);
  const before = meal?.meal_items.reduce((sum, item) => sum + item.kcal, 0) ?? 0;
  const [first] = meal?.meal_items ?? [];
  await press(first?.name ?? '');
  await pass(600);
  await type('Calories', String((first?.kcal ?? 0) + 100));
  await press('Save food');
  await pass(600);
  await press(/^Save (meal|changes)$/);
  await pass(800);
  const after = state().meals.find((item) => item.id === meal?.id)?.meal_items.reduce((sum, item) => sum + item.kcal, 0);
  expect(after).toBe(before + 100);
});
it('keeps the saved weight when the unit changes', async () => {
  const before = JSON.stringify(state().weights);
  await openApp('/settings');
  await press('Pounds');
  await pass(600);
  expect(JSON.stringify(state().weights)).toBe(before);
  await act(async () => fireEvent.press(screen.getByLabelText('Close')));
  await pass(800);
  expect(screen.getAllByText(/ lb$/).length).toBeGreaterThan(0);
});
