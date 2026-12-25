import { create } from 'zustand';
import { keep, readKept } from '@/lib/keep';

export type ThemeChoice = 'system' | 'light' | 'dark';
interface Preferences {
  /** Whether this phone has shown the intro. Someone who has seen it never meets it again by accident. */
  introSeen: boolean;
  theme: ThemeChoice;
  finishIntro: () => void;
  chooseTheme: (theme: ThemeChoice) => void;
}

export const usePreferences = create<Preferences>((set) => ({
  introSeen: readKept('intro_seen', false),
  theme: readKept<ThemeChoice>('theme', 'system'),
  finishIntro: () => {
    keep('intro_seen', true);
    set({ introSeen: true });
  },
  chooseTheme: (theme) => {
    keep('theme', theme);
    set({ theme });
  },
}));
