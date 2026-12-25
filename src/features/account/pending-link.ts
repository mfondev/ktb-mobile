import { type Href, router } from 'expo-router';
import { useEffect } from 'react';
import { forget, keep, readKept } from '@/lib/keep';

const key = 'pending_link';
/** Remembers where a link wanted to go, for someone who must log in first. */
export const rememberLink = (path: string): void => keep(key, path);

/** Opens the remembered link once the person is in. */
export function usePendingLink(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const path = readKept<string | null>(key, null);
    if (!path) return;
    forget(key);
    // The tabs must be there first, so that Back leads to Today.
    const timer = setTimeout(() => router.push(path as Href), 400);
    return () => clearTimeout(timer);
  }, [ready]);
}
