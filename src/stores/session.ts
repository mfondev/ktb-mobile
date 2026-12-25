import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { forget, keep, readKept } from '@/lib/keep';

const tokenKey = 'ktb_login';
interface Login {
  /** Proves who is logged in. It lives in the phone's keychain and is never logged. */
  token: string | null;
  hasProfile: boolean;
  /** Why someone is back at the login screen, when they did not ask for it. */
  expired: boolean;
  logIn: (token: string, hasProfile: boolean) => void;
  finishProfile: () => void;
  logOut: (expired?: boolean) => void;
}

/** The keychain on iPhone outlives the app. A token without this phone's own record is from an old install. */
function keptToken(): string | null {
  if (!readKept('logged_in', false)) return null;
  return SecureStore.getItem(tokenKey);
}

export const useLogin = create<Login>((set) => ({
  token: keptToken(),
  hasProfile: readKept('has_profile', false),
  expired: false,
  logIn: (token, hasProfile) => {
    SecureStore.setItem(tokenKey, token);
    keep('logged_in', true);
    keep('has_profile', hasProfile);
    set({ token, hasProfile, expired: false });
  },
  finishProfile: () => {
    keep('has_profile', true);
    set({ hasProfile: true });
  },
  logOut: (expired = false) => {
    void SecureStore.deleteItemAsync(tokenKey);
    forget('logged_in');
    forget('has_profile');
    set({ token: null, hasProfile: false, expired });
  },
}));
