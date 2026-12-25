/** Small settings that this phone keeps. Reading is instant, so nothing flashes while the app opens. */
import Storage from 'expo-sqlite/kv-store';

export function readKept<T>(key: string, fallback: T): T {
  const text = Storage.getItemSync(key);
  if (text === null) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    // A damaged value is the same as no value.
    return fallback;
  }
}
export const keep = (key: string, value: unknown): void => Storage.setItemSync(key, JSON.stringify(value));
export const forget = (key: string): void => void Storage.removeItemSync(key);
