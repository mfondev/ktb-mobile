/** News that arrives while the app is open: a partner's set, a message, someone typing. */
import { listen, tell } from '@/mock/bus';

export type LiveEvent = 'changed' | 'read' | 'notice' | 'chat' | 'here' | 'cheer' | 'typing';
export interface News {
  event: LiveEvent;
  /** Who caused it. Missing when it does not matter. */
  from?: string;
  text?: string;
  /** The people who are connected, for `here`. */
  here?: string[];
}
/** `user:<id>`, `session:<id>` or `conversation:<id>`. */
export type Room = `${'user' | 'session' | 'conversation'}:${string}`;

/** Follows a room until the returned function is called. */
export const follow = (room: Room, onNews: (news: News) => void): (() => void) => listen(room, onNews);

/** Tells the others in a room something that is not stored, such as a reaction. */
export const say = (room: Room, news: News): void => tell(room, news, 'phone');
