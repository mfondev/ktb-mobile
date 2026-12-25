import type { QueryClient } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { keys, useProfile } from '@/features/data';
import { flush, type SetServer } from '@/lib/offline/outbox';
import { workoutStore } from '@/lib/offline/store';
import * as sessions from '@/services/sessions';
import { useOnline } from '@/stores/connection';

/** Counts up whenever the sets on this phone change, so that screens read them again. */
export const useOutbox = create<{ version: number }>(() => ({ version: 0 }));
export const outboxChanged = (): void => useOutbox.setState(({ version }) => ({ version: version + 1 }));

const server: SetServer = {
  save: sessions.saveSet,
  clear: ({ session_exercise_id, set_number, recorded_at }) => sessions.clearSet(session_exercise_id, set_number, recorded_at),
  finish: sessions.finishSession,
};

/** Sends every set that waits on this phone, then shows what changed. */
export async function sync(client: QueryClient, user: string): Promise<void> {
  if (!user) return;
  const changed = await flush(workoutStore(), user, server);
  outboxChanged();
  if (changed.length === 0) return;
  changed.forEach((id) => void client.invalidateQueries({ queryKey: keys.session(id) }));
  for (const queryKey of [keys.dashboard, keys.history, keys.bests]) void client.invalidateQueries({ queryKey });
}

/** Sends waiting sets when the app opens, when it comes back, and when the connection returns. */
export function useSync(): void {
  const client = useQueryClient();
  const online = useOnline();
  const { id } = useProfile();
  useEffect(() => {
    if (!online) return;
    void sync(client, id);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sync(client, id);
    });
    return () => listener.remove();
  }, [client, id, online]);
}
