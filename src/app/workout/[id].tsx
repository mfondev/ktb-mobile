import { useLocalSearchParams } from 'expo-router';
import { SessionScreen } from '@/features/together/session-screen';

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionScreen key={id} id={id} />;
}
