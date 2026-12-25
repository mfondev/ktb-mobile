import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { Notice, SampleTag } from '@/components/ui/notice';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { keys, useAct, useEstimatesLeft, useMealIdeas, useProfile, useToday } from '@/features/data';
import { type MealDraft, MealForm } from '@/features/food/meal-form';
import { slotAt } from '@/features/food/slots';
import { takePhoto } from '@/features/camera/take-photo';
import { explain } from '@/lib/errors';
import { feel } from '@/lib/haptics';
import { newId } from '@/lib/ids';
import { leave } from '@/lib/leave';
import { choosePhoto } from '@/lib/photos';
import { cleanAiFood, formatNumber, fromClock, mealSlots, type MealSlot, mealTotals, toClock } from '@/lib/shared';
import type { PhotoFile } from '@/services/client';
import { estimate, saveMeal } from '@/services/food';
import { previewOf, uploadPhoto } from '@/services/photos';
import type { Meal } from '@/services/schemas';
import { updateMe } from '@/services/users';

/** Words, a photo or both become a list of foods to check. Everything can also be typed by hand. */
export default function AddMeal() {
  const params = useLocalSearchParams<{ slot?: MealSlot; day?: string; photo?: string }>();
  const me = useProfile();
  const today = useToday();
  const ideas = useMealIdeas();
  const left = useEstimatesLeft();
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<PhotoFile | null>(null);
  const [draft, setDraft] = useState<(MealDraft & { ai: boolean; key: number }) | null>(null);
  const [question, setQuestion] = useState<{ question: string; options: string[] } | null>(null);
  // Made once, so that saving again after a lost connection never makes a second meal.
  const [id] = useState(newId);
  const slot = params.slot && mealSlots.includes(params.slot) ? params.slot : slotAt(Number(toClock(new Date(), me.time_zone).slice(11, 13)));
  const agree = useAct(() => updateMe({ ai_consent: true }), { refresh: [keys.me], onDone: () => undefined });

  const guess = useAct((answer?: { question: string; option: string }) => estimate(text.trim(), photo, answer), {
    refresh: [keys.estimates], quiet: true,
    onDone: ({ meal }) => {
      feel.done();
      setQuestion(meal.follow_up);
      setDraft((before) => ({ name: before?.name ?? text.trim().slice(0, 120), slot: before?.slot ?? slot, items: meal.foods.map(cleanAiFood), favourite: before?.favourite ?? false, ai: true, key: (before?.key ?? 0) + 1 }));
    },
  });
  const save = useAct(async (meal: MealDraft) => {
    // A meal on an earlier day keeps the time of now, on that day.
    const time = params.day && params.day !== today ? fromClock(`${params.day}T${toClock(new Date(), me.time_zone).slice(11)}`, me.time_zone) : new Date();
    await saveMeal({ id, name: meal.name, slot: meal.slot, eaten_at: time.toISOString(), is_favourite: meal.favourite, estimated_by_ai: draft?.ai ?? false, items: meal.items });
    if (photo) await uploadPhoto(photo, { purpose: 'meal', meal_id: id });
  }, { refresh: [keys.meals, keys.ideas, keys.dashboard], done: 'Meal saved', onDone: leave });

  const opened = useRef(false);
  useEffect(() => {
    if (!params.photo || opened.current) return;
    opened.current = true;
    takePhoto('meal', setPhoto);
  }, [params.photo]);

  const again = (meal: Meal) => setDraft({ name: meal.name, slot, items: meal.meal_items, favourite: false, ai: meal.estimated_by_ai, key: 1 });
  const byHand = () => setDraft({ name: text.trim().slice(0, 120), slot, items: [], favourite: false, ai: false, key: 1 });
  const choose = async () => {
    const chosen = await choosePhoto();
    if (chosen) setPhoto(chosen);
  };

  if (draft) return (
    <MealForm
      key={draft.key} first={draft} saving={save.isPending} onSave={(meal) => save.mutate(meal)}
      top={
        <>
          {photo ? <Image source={previewOf(photo)} style={styles.photo} contentFit="cover" accessibilityLabel="Your meal" /> : null}
          {draft.ai ? <View style={styles.tag}><SampleTag>Sample estimate</SampleTag><Text look="small" shade="soft" style={styles.grow}>An estimate can be wrong. Check each food before you save.</Text></View> : null}
          {draft.ai && draft.items.length === 0 ? <Notice>No food found. Add it by hand, or go back and describe it in other words.</Notice> : null}
          {question ? <Section title={question.question}><Choices label={question.question} value={undefined} onChange={(option) => guess.mutate({ question: question.question, option })} options={question.options.map((value) => ({ value, label: value }))} /></Section> : null}
        </>
      }
      actions={<Button look="quiet" onPress={() => { setDraft(null); setQuestion(null); }}>Describe it again</Button>}
    />
  );

  const ready = Boolean(text.trim() || photo);
  const none = left.data?.remaining === 0;
  return (
    <Screen footer={me.ai_consent_at ? <Button size="big" busy={guess.isPending} disabled={!ready || none} onPress={() => guess.mutate(undefined)}>{guess.isPending ? 'Looking at your meal' : 'Estimate calories'}</Button> : undefined}>
      <Field label="What did you eat?" value={text} onChangeText={setText} multiline maxLength={500} placeholder="Two wraps of eba with egusi soup and beef" />
      {photo ? (
        <View style={styles.block}>
          <Image source={previewOf(photo)} style={styles.photo} contentFit="cover" accessibilityLabel="Your meal" />
          <Button look="quiet" onPress={() => setPhoto(null)}>Remove photo</Button>
        </View>
      ) : (
        <ButtonRow>
          <Button look="secondary" icon="camera" onPress={() => takePhoto('meal', setPhoto)}>Take photo</Button>
          <Button look="secondary" icon="image" onPress={() => void choose()}>Choose photo</Button>
        </ButtonRow>
      )}
      {me.ai_consent_at ? (left.data ? <View style={styles.tag}>{left.data.sample ? <SampleTag>Sample estimates</SampleTag> : null}<Text look="small" shade="soft" style={styles.grow}>{none ? "You have used today's estimates. You can still type everything in." : `${left.data.remaining} estimates left today.`}</Text></View> : null) : (
        <Section title="Estimates by AI">
          <Text>If you agree, KTB sends your words and meal photo to an AI service to estimate the calories. Nothing else about you is sent. In this version the estimate is made on your phone from sample data.</Text>
          <Button busy={agree.isPending} onPress={() => agree.mutate()}>I agree</Button>
        </Section>
      )}
      {guess.error ? <Notice tone="error">{explain(guess.error)}</Notice> : null}
      <Button look="quiet" icon="pencil" onPress={byHand}>Enter it by hand</Button>
      {([['Favourites', ideas.data?.favourites], ['Recent meals', ideas.data?.recent]] as const).map(([title, meals]) => meals?.length ? (
        <Section key={title} title={title}>{meals.slice(0, 6).map((meal, index, all) => <Row key={meal.id} title={meal.name} about={me.hide_calories ? meal.meal_items.map((item) => item.name).join(', ') : `${formatNumber(mealTotals(meal.meal_items).kcal, 0)} kcal, ${meal.meal_items.length} ${meal.meal_items.length === 1 ? 'food' : 'foods'}`} icon={title === 'Favourites' ? 'heart' : 'history'} onPress={() => again(meal)} last={index === all.length - 1} />)}</Section>
      ) : null)}
    </Screen>
  );
}
const styles = StyleSheet.create({ photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16 }, block: { gap: 4 }, tag: { flexDirection: 'row', alignItems: 'center', gap: 10 }, grow: { flex: 1 } });
