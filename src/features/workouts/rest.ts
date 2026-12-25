import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export const secondsLeft = (endsAt: string | null | undefined, now = Date.now()): number => (endsAt ? Math.max(0, Math.ceil((Date.parse(endsAt) - now) / 1000)) : 0);

/**
 * Seconds until a rest ends. It is worked out from the clock each time, never counted down,
 * so it is right again the moment someone returns to the app.
 */
export function useRest(endsAt: string | null | undefined, onEnd?: () => void): number {
  const [, redraw] = useState(0);
  const left = secondsLeft(endsAt);
  const running = left > 0;
  useEffect(() => {
    if (!running) return;
    const update = () => {
      redraw((count) => count + 1);
      if (secondsLeft(endsAt) === 0 && AppState.currentState !== 'background') onEnd?.();
    };
    const timer = setInterval(update, 250);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') redraw((count) => count + 1);
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [endsAt, onEnd, running]);
  return left;
}
