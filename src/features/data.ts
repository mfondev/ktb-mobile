/** The data of every screen, as hooks. Screens use these and never call a service to read something. */
import { type QueryKey, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { showToast } from '@/components/ui/toast';
import { explain } from '@/lib/errors';
import { feel } from '@/lib/haptics';
import { keep, readKept } from '@/lib/keep';
import { addDays, dayIn } from '@/lib/shared';
import * as food from '@/services/food';
import * as messages from '@/services/messages';
import * as partners from '@/services/partners';
import * as progress from '@/services/progress';
import type { Profile } from '@/services/schemas';
import * as users from '@/services/users';
import * as workouts from '@/services/workouts';
import { useLogin } from '@/stores/session';

export const keys = {
  me: ['me'], dashboard: ['dashboard'], notices: ['notices'], partners: ['partners'], blocked: ['blocked'], inviteLink: ['invite-link'], chats: ['chats'],
  workouts: ['workouts'], exercises: ['exercises'], history: ['history'], bests: ['bests'], weights: ['weights'], measurements: ['measurements'], bodyPhotos: ['body-photos'],
  meals: ['meals'], ideas: ['ideas'], estimates: ['estimates'], sessions: ['session'],
  exerciseHistory: (id: string) => ['bests', id], session: (id: string) => ['session', id], messages: (id: string) => ['messages', id], meal: (id: string) => ['meals', 'one', id],
} as const satisfies Record<string, QueryKey | ((id: string) => QueryKey)>;

const nobody: Profile = {
  id: '', email: '', name: '', username: '', weight_unit: 'kg', length_unit: 'cm', adult_confirmed_at: null, goal: null, plate_colour: 'red', time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  hide_weight: false, hide_calories: false, hide_body_photos: false, ai_consent_at: null, avatar_id: null, created_at: new Date(0).toISOString(),
};
/** The person who is logged in. The last copy is kept on the phone, so units and names are right from the first frame. */
export function useProfile(): Profile {
  const loggedIn = useLogin((state) => state.token !== null && state.hasProfile);
  const { data } = useQuery({
    queryKey: keys.me,
    enabled: loggedIn,
    queryFn: async () => {
      const me = await users.getMe();
      keep('me', me);
      return me;
    },
    initialData: () => readKept<Profile | undefined>('me', undefined),
    initialDataUpdatedAt: 0,
  });
  return data ?? nobody;
}
export const useToday = (): string => dayIn(new Date(), useProfile().time_zone);

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: users.getDashboard });
export const useNotices = () => useQuery({ queryKey: keys.notices, queryFn: users.getNotices });
export const usePartners = () => useQuery({ queryKey: keys.partners, queryFn: partners.getPartners });
export const useBlocked = () => useQuery({ queryKey: keys.blocked, queryFn: partners.getBlocked });
export const useInviteLink = () => useQuery({ queryKey: keys.inviteLink, queryFn: partners.getInviteLink });
export const useChats = () => useQuery({ queryKey: keys.chats, queryFn: messages.getChats });
export const useWorkouts = () => useQuery({ queryKey: keys.workouts, queryFn: workouts.getWorkouts });
export const useExercises = () => useQuery({ queryKey: keys.exercises, queryFn: workouts.getExercises, staleTime: 60_000 });
export const useHistory = () => useQuery({ queryKey: keys.history, queryFn: () => workouts.getHistory(true) });
export const useBests = () => useQuery({ queryKey: keys.bests, queryFn: workouts.getBests });
export const useExerciseHistory = (id: string) => useQuery({ queryKey: keys.exerciseHistory(id), queryFn: () => workouts.getExerciseHistory(id) });
export const useWeights = () => useQuery({ queryKey: keys.weights, queryFn: progress.getWeights });
export const useMeasurements = () => useQuery({ queryKey: keys.measurements, queryFn: progress.getMeasurements });
export const useBodyPhotos = () => useQuery({ queryKey: keys.bodyPhotos, queryFn: progress.getBodyPhotos });
export const useMeals = (day: string) => useQuery({ queryKey: [...keys.meals, day], queryFn: () => food.getMeals(day) });
/** The seven days that end with `day`. */
export const useWeekOfMeals = (day: string) => useQuery({ queryKey: [...keys.meals, 'week', day], queryFn: () => food.getMeals(addDays(day, -6), 7) });
export const useMeal = (id: string, enabled = true) => useQuery({ queryKey: keys.meal(id), queryFn: () => food.getMeal(id), enabled });
export const useMealIdeas = () => useQuery({ queryKey: keys.ideas, queryFn: food.getMealIdeas });
export const useEstimatesLeft = () => useQuery({ queryKey: keys.estimates, queryFn: food.getEstimatesLeft });

interface ActOptions<Result> {
  /** What to fetch again afterwards. */
  refresh?: readonly QueryKey[];
  /** A short message, shown only once it has really worked. */
  done?: string;
  onDone?: (result: Result) => void;
  /** The screen shows the error itself. */
  quiet?: boolean;
}
/** Something that a person does. It says so when it did not work, and never before it has worked. */
export function useAct<Input = void, Result = unknown>(act: (input: Input) => Promise<Result>, { refresh = [], done, onDone, quiet = false }: ActOptions<Result> = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: act,
    onSuccess: (result) => {
      refresh.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
      if (done) showToast(done);
      onDone?.(result);
    },
    onError: (error) => {
      feel.wrong();
      if (!quiet) showToast(explain(error), 'error');
    },
  });
}
