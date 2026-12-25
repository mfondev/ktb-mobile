import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { keys, useProfile } from '@/features/data';
import { follow } from '@/services/live';

/** Keeps badges and partner activity fresh while the app is open. */
export function useUserNews(): void {
  const client = useQueryClient();
  const { id } = useProfile();
  useEffect(() => {
    if (!id) return;
    return follow(`user:${id}`, () => {
      for (const queryKey of [keys.dashboard, keys.chats, keys.partners]) void client.invalidateQueries({ queryKey });
    });
  }, [client, id]);
}
