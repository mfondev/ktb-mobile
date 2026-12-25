import { act, fireEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { Alert, Linking, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { state } from '@/mock/state';
import { closeApp, freshPhone, openApp, pass } from './app';
import { screens } from './screens';

const roles = ['button', 'link', 'tab', 'radio', 'switch', 'checkbox'];
type Node = ReturnType<typeof screen.getByTestId>;
/** The screen that something is on. All five tabs are open at once, and each only answers for its own buttons. */
function screenOf(node: Node): string {
  for (let up: Node | null = node; up; up = up.parent) if (String(up.type) === 'RNSScreen') return String(up.props.screenId);
  return '';
}
/** Everything on one screen that can be pressed now. A choice that is on already has nothing left to do. */
const pressable = (words: RegExp): Node[] => roles.flatMap((role) => screen.queryAllByRole(role as 'button')).filter((node) => {
  if (screenOf(node) !== screenOf(screen.getAllByText(words).at(-1) as Node)) return false;
  const { props } = node;
  const now = (props.accessibilityState ?? {}) as { disabled?: boolean; selected?: boolean; checked?: boolean };
  return !now.disabled && !now.selected && !(props.accessibilityRole === 'radio' && now.checked);
});
type Drawn = { type?: string; props?: Record<string, unknown>; children?: unknown[] | null } | string | null;
/** What is on the screen, as text. Refs, functions and elements inside props are left out: what they draw is in the children. */
function picture(node: unknown): string {
  if (Array.isArray(node)) return node.map(picture).join('');
  if (node === null || typeof node !== 'object') return String(node);
  const { type, props = {}, children } = node as Exclude<Drawn, string | null>;
  const seen = new WeakSet();
  const shown = JSON.stringify(props, (_key, value: unknown) => {
    if (typeof value === 'function') return undefined;
    if (typeof value !== 'object' || value === null) return value;
    if (seen.has(value) || '$$typeof' in value) return undefined;
    seen.add(value);
    return value;
  });
  return `<${type ?? ''} ${shown}>${picture(children ?? [])}`;
}
const wordsOf = (node: unknown): string => (typeof node === 'string' ? node : ((node as { children?: unknown[] } | null)?.children ?? []).map(wordsOf).join(' '));
const nameOf = (node: Node): string => String(node.props.accessibilityLabel ?? wordsOf(node));
const outside = () => [Alert.alert, Share.share, Linking.openURL, Clipboard.setStringAsync, ImagePicker.launchImageLibraryAsync, Sharing.shareAsync].reduce((sum, made) => sum + (jest.isMockFunction(made) ? made.mock.calls.length : 0), 0);
/** All that a press could change: the place, the picture, the data, or something outside the app. */
const world = () => [(screen as unknown as { getPathname: () => string }).getPathname(), picture(screen.toJSON()), JSON.stringify(state()), outside()].join('\n');

/** Opens a screen once for each of its buttons, presses it, and expects that something happens. */
export function pressAll(part: number, parts: number): void {
  jest.useFakeTimers();
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    freshPhone();
  });
  afterEach(closeApp);
  it.each(screens.filter((_screen, index) => index % parts === part))('every button on %s does something', async (_name, path, words) => {
    const dead: string[] = [];
    let count = 1;
    for (let index = 0; index < count; index += 1) {
      freshPhone();
      await openApp(typeof path === 'string' ? path : path());
      const all = pressable(words);
      count = all.length;
      const button = all[index];
      if (!button) break;
      const before = world();
      const name = nameOf(button);
      await act(async () => fireEvent.press(button));
      await pass(500);
      if (world() === before) dead.push(name);
      await screen.unmount();
      closeApp();
    }
    expect(dead).toEqual([]);
  }, 120_000);
}
