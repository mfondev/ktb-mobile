import { rememberLink } from '@/features/account/pending-link';
import { useLogin } from '@/stores/session';

/** The links that KTB shares: invites, workouts and chats. */
const shared = /^\/?(invite|workout|together|chat|partners|exercise)(\/|$)/;

/** Sees every link before the router does. A link for someone who is not logged in waits until they are. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  // `ktb://invite/x` and `exp://host/--/invite/x` both become `/invite/x`.
  const inside = path.includes('/--/') ? (path.split('/--/')[1] ?? '') : path.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const { token, hasProfile } = useLogin.getState();
  if (!shared.test(inside) || (token && hasProfile)) return path;
  rememberLink(`/${inside.replace(/^\//, '')}`);
  return '/';
}
