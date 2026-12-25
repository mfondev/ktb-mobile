import { forget } from '@/lib/keep';
import { workoutStore } from '@/lib/offline/store';
import { useDev } from '@/stores/dev';
import { setHealthAnswer } from './health';
import { stopPartners } from './partner';
import { resetState, state } from './state';

/** Puts all sample data back as it was on the first day. */
export function resetSamples(): void {
  stopPartners();
  for (const { id } of state().users) workoutStore().clear(id);
  resetState();
  for (const key of ['me', 'health', 'pending_link']) forget(key);
  setHealthAnswer('normal');
  useDev.setState({ network: 'normal', answer: 'normal', partner: 'normal', loginExpired: false });
}
