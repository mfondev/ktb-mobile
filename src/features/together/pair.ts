import { pairColours, type PlateColour } from '@/lib/shared';
import type { SessionMember, SessionView } from '@/services/schemas';

export interface Side {
  member: SessionMember;
  colour: PlateColour;
}
/** The two sides of a workout. The phone's owner is always on the left. */
export function sidesOf(view: SessionView, me: string): { mine: Side | null; theirs: Side | null } {
  const colours = pairColours(view.members);
  const side = (member: SessionMember | undefined): Side | null => (member ? { member, colour: colours[member.id] ?? member.plate_colour } : null);
  return { mine: side(view.members.find((member) => member.id === me)), theirs: side(view.members.find((member) => member.id !== me)) };
}
export type PartnerState = 'none' | 'invited' | 'here' | 'away' | 'left' | 'finished';
/** What the other person is doing now. In a "later" workout nobody has to be here at the same time. */
export function partnerState(view: SessionView, theirs: Side | null, here: string[]): PartnerState {
  if (!theirs) return 'none';
  const { state, finished_at: finished, id } = theirs.member;
  if (state === 'left') return 'left';
  if (state === 'invited') return 'invited';
  if (finished) return 'finished';
  return view.mode === 'later' || here.includes(id) ? 'here' : 'away';
}
