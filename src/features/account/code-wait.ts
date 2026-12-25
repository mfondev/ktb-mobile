import { useEffect, useState } from 'react';
import { create } from 'zustand';

/** When the last code was sent, so that the wait goes on while someone moves between the screens. */
export const useCodeSent = create<{ email: string; at: number }>(() => ({ email: '', at: 0 }));
export const codeWait = 60;

/** Seconds until another code can be sent. */
export function useCodeWait(): number {
  const at = useCodeSent((state) => state.at);
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((at + codeWait * 1000 - now) / 1000));
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [at]);
  return left;
}
