import { create } from 'zustand';

export interface SetPlace {
  exercise: string;
  set: number;
}
/** The set that someone chose to look at. Without one, a workout shows the next set that is not done. */
export const useShownSet = create<{ session: string | null; place: SetPlace | null }>(() => ({ session: null, place: null }));
export const showSet = (session: string, place: SetPlace | null): void => useShownSet.setState({ session, place });
