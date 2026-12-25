import type { News, Room } from '@/services/live';

type Listener = (news: News) => void;
const rooms = new Map<Room, Set<Listener>>();
/** Tell someone who enters a room who is already there. */
const greeters = new Set<(room: Room, listener: Listener) => void>();
export const greet = (greeter: (room: Room, listener: Listener) => void): void => void greeters.add(greeter);
const partnerEars = new Set<(room: Room, news: News) => void>();

export function listen(room: Room, listener: Listener): () => void {
  const inRoom = rooms.get(room) ?? new Set<Listener>();
  rooms.set(room, inRoom.add(listener));
  greeters.forEach((greet) => greet(room, listener));
  return () => void inRoom.delete(listener);
}

/** Passes news on. What the phone says goes to the sample partner, and what the partner says goes to the phone. */
export function tell(room: Room, news: News, from: 'phone' | 'server' = 'server'): void {
  if (from === 'phone') partnerEars.forEach((hear) => hear(room, news));
  else rooms.get(room)?.forEach((listener) => listener(news));
}
export const hearPhone = (hear: (room: Room, news: News) => void): void => void partnerEars.add(hear);
