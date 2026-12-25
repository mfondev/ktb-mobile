import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';
import { AppError } from './errors';

/** Requests also run offline, because they fail at once with a clear error instead of waiting for ever. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { networkMode: 'always', refetchOnReconnect: true, staleTime: 10_000, retry: (count, error) => !(error instanceof AppError) && count < 2 },
    mutations: { networkMode: 'always', retry: false },
  },
});

/** Fetches again when someone returns to the app. */
export function refreshOnReturn(): () => void {
  const listener = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
  return () => listener.remove();
}
