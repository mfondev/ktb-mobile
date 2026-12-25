import { create } from 'zustand';

export type ForcedNetwork = 'normal' | 'slow' | 'offline';
export type ForcedAnswer = 'normal' | 'empty' | 'error';
export type ForcedPartner = 'normal' | 'away' | 'leaves';

interface DevStates {
  network: ForcedNetwork;
  answer: ForcedAnswer;
  partner: ForcedPartner;
  /** The next request is refused, as if the login had run out. */
  loginExpired: boolean;
  set: (change: Partial<Omit<DevStates, 'set'>>) => void;
}

/** States that the developer menu forces, to see how each screen copes. They are gone after a restart. */
export const useDev = create<DevStates>((set) => ({ network: 'normal', answer: 'normal', partner: 'normal', loginExpired: false, set }));
