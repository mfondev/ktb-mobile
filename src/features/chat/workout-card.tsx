import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SplitBar } from '@/components/split-bar';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { keys, useAct, useProfile } from '@/features/data';
import { describeSet, formatLoad, pairColours, setFill } from '@/lib/shared';
import { didItToo } from '@/services/messages';
import type { CardExercise, ChatMessage, Person } from '@/services/schemas';
import { useColours } from '@/theme';

const sumOf = (exercises: CardExercise[]): number => {
  const fills = exercises.flatMap((exercise) => Array.from({ length: exercise.target_sets }, (_, index) => setFill(exercise.results.find((result) => result.set_number === index + 1))));
  return fills.length ? fills.reduce((sum, fill) => sum + fill, 0) / fills.length : 0;
};
/** The best set of an exercise in words, such as "3 sets, 10 at 60 kg". */
function short(exercise: CardExercise | undefined, unit: 'kg' | 'lb', narrow: boolean): string {
  const done = exercise?.results.filter((result) => result.status !== 'skipped') ?? [];
  if (!done.length) return 'Not done';
  const best = [...done].sort((a, b) => (b.actual_weight_kg ?? 0) - (a.actual_weight_kg ?? 0) || (b.completed_reps ?? 0) - (a.completed_reps ?? 0))[0];
  const top = best ? `${describeSet(best)}${best.actual_weight_kg ? ` at ${formatLoad(best.actual_weight_kg, unit)}` : ''}` : '';
  // Two results side by side only have room for the best set.
  return narrow ? top : `${done.length} ${done.length === 1 ? 'set' : 'sets'}, ${top}`;
}

/** A finished workout in a chat. "I did it too" opens the same one, and then the card shows both. */
export function WorkoutCard({ message, me, other }: { message: ChatMessage; me: Person; other: Person }) {
  const colours = useColours();
  const { weight_unit: unit } = useProfile();
  const open = useAct(() => didItToo(message.id), { refresh: [keys.dashboard, ['messages']], onDone: ({ session_id: id }) => router.push({ pathname: '/workout/[id]', params: { id } }) });
  const { card, reply } = message.attachment ?? { card: null, reply: null };
  if (!card) return null;
  const fromMe = message.sender_id === me.id;
  const pair = pairColours([me, other]);
  const [sender, answerer] = fromMe ? [me, other] : [other, me];
  const both = reply?.status === 'finished';
  const name = (person: Person) => (person.id === me.id ? 'You' : person.name);
  return (
    <View style={[styles.card, { backgroundColor: colours.surface, borderColor: colours.line }]}>
      <Text look="heading">{card.name}</Text>
      <SplitBar height={34} locked={both} left={{ colour: pair[sender.id] ?? sender.plate_colour, fill: sumOf(card.exercises) }} right={{ colour: pair[answerer.id] ?? answerer.plate_colour, fill: both ? sumOf(reply.exercises) : 0 }} label={`${name(sender)} did ${card.name}. ${both ? `${name(answerer)} did it too.` : ''}`} />
      <View style={styles.names}><Text look="label">{name(sender)}</Text><Text look="label" shade={both ? 'ink' : 'soft'}>{both ? name(answerer) : fromMe ? `${other.name} has not done it yet` : 'Your side is empty'}</Text></View>
      {card.exercises.map((exercise, index) => (
        <View key={`${exercise.name}-${index}`} style={styles.exercise}>
          <Text look="label">{exercise.name}</Text>
          <View style={styles.names}>
            <Text look="small" shade="soft" style={styles.half}>{short(exercise, unit, both)}</Text>
            {both ? <Text look="small" shade="soft" style={[styles.half, styles.end]}>{short(reply.exercises.find((item) => item.name === exercise.name), unit, true)}</Text> : null}
          </View>
        </View>
      ))}
      {!fromMe && !reply ? <Button plate={pair[me.id]} busy={open.isPending} onPress={() => open.mutate()}>I did it too</Button> : null}
      {!fromMe && reply && !both ? <Button plate={pair[me.id]} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: reply.session_id ?? '' } })}>Continue your side</Button> : null}
      {both && !fromMe && reply.session_id ? <Button look="secondary" onPress={() => router.push({ pathname: '/together/summary/[id]', params: { id: reply.session_id ?? '' } })}>See your sets</Button> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 12, width: 300, maxWidth: '100%' },
  names: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  exercise: { gap: 2 },
  half: { flex: 1 },
  end: { textAlign: 'right' },
});
