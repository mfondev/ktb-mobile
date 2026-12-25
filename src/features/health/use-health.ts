import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { keep, readKept } from '@/lib/keep';
import { sampleHealth } from '@/mock/health';
import type { HealthKind, HealthSource } from '@/services/health';

export const healthKinds: HealthKind[] = ['workouts', 'steps', 'active_calories', 'exercise_minutes', 'weight', 'heart_rate'];
/** The one place to change when KTB reads the real Apple Health. */
export const healthSource: HealthSource = sampleHealth;

interface HealthChoice {
  connected: boolean;
  kinds: HealthKind[];
  syncedAt: string | null;
  /** Whether KTB holds data that it read before. */
  imported: boolean;
}
const none: HealthChoice = { connected: false, kinds: healthKinds, syncedAt: null, imported: false };
export const useHealthChoice = create<HealthChoice>(() => readKept<HealthChoice>('health', none));
const change = (part: Partial<HealthChoice>): void => {
  useHealthChoice.setState(part);
  keep('health', useHealthChoice.getState());
};

export function useHealth() {
  const client = useQueryClient();
  const choice = useHealthChoice();
  const available = useQuery({ queryKey: ['health', 'available'], queryFn: async () => Platform.OS === 'ios' && (await healthSource.isAvailable()) });
  const readings = useQuery({ queryKey: ['health', 'read', choice.kinds, choice.syncedAt], queryFn: () => healthSource.read(choice.kinds), enabled: choice.connected && choice.imported });
  const sync = () => change({ syncedAt: new Date().toISOString(), imported: true });
  return {
    choice, available, readings, sync,
    connect: () => { change({ connected: true }); sync(); },
    toggle: (kind: HealthKind) => change({ kinds: choice.kinds.includes(kind) ? choice.kinds.filter((item) => item !== kind) : healthKinds.filter((item) => item === kind || choice.kinds.includes(item)) }),
    /** Stops reading. What was read before stays until someone deletes it. */
    disconnect: () => change({ connected: false }),
    forget: () => {
      change({ imported: false, syncedAt: null });
      client.removeQueries({ queryKey: ['health', 'read'] });
    },
  };
}
