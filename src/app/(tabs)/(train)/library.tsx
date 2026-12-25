import { router } from 'expo-router';
import { Button } from '@/components/ui/button';
import { ExerciseList } from '@/features/workouts/exercise-list';

export default function Library() {
  return <ExerciseList onPress={({ id }) => router.push({ pathname: '/exercise/[id]', params: { id } })} below={<Button look="secondary" icon="plus" onPress={() => router.push('/sheet/new-exercise')}>Add your own exercise</Button>} bottom={140} />;
}
