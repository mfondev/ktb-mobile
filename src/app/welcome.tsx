import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { FadeInRight, FadeOutLeft, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';
import { Notice } from '@/components/ui/notice';
import { SwitchRow } from '@/components/ui/row';
import { Text } from '@/components/ui/text';
import { BarSteps } from '@/features/account/bar-steps';
import { PhotoChoice } from '@/features/account/photo-choice';
import { keys, useAct } from '@/features/data';
import { codeOf, explain } from '@/lib/errors';
import { feel } from '@/lib/haptics';
import { keep } from '@/lib/keep';
import { type LengthUnit, usernameSchema, type WeightUnit } from '@/lib/shared';
import { hideSplash } from '@/lib/splash';
import type { PhotoFile } from '@/services/client';
import { uploadPhoto } from '@/services/photos';
import { createProfile, getMe } from '@/services/users';
import { useLogin } from '@/stores/session';
import { useColours } from '@/theme';

type Step = 'name' | 'username' | 'units' | 'goal' | 'photo' | 'age';
const steps: Step[] = ['name', 'username', 'units', 'goal', 'photo', 'age'];
const questions: Record<Step, { title: string; about: string }> = {
  name: { title: 'What should we call you?', about: 'Your partners see this name.' },
  username: { title: 'Pick a username', about: 'Partners use it to find you. Nobody can browse a list of users.' },
  units: { title: 'Which units do you use?', about: 'You can change them at any time. Your saved numbers stay the same.' },
  goal: { title: 'What are you training for?', about: 'Optional. Only you see it.' },
  photo: { title: 'Add a photo?', about: 'Optional. It helps your partners to know that it is you.' },
  age: { title: 'One last thing', about: 'KTB is for adults.' },
};

/** The first run for a new account: one short question at a time. */
export default function Welcome() {
  const insets = useSafeAreaInsets();
  const colours = useColours();
  const client = useQueryClient();
  const [step, setStep] = useState<Step>('name');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [weight, setWeight] = useState<WeightUnit>('kg');
  const [length, setLength] = useState<LengthUnit>('cm');
  const [goal, setGoal] = useState('');
  const [photo, setPhoto] = useState<PhotoFile | null>(null);
  const [adult, setAdult] = useState(false);
  const [error, setError] = useState<string>();
  const index = steps.indexOf(step);

  const create = useAct(async () => {
    await createProfile({ name: name.trim(), username: usernameSchema.parse(username), weight_unit: weight, length_unit: length, plate_colour: 'red', goal: goal.trim(), time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    if (photo) await uploadPhoto(photo, { purpose: 'avatar' });
    return getMe();
  }, {
    quiet: true,
    onDone: (me) => {
      feel.done();
      keep('me', me);
      client.setQueryData(keys.me, me);
      useLogin.getState().finishProfile();
      router.replace('/today');
    },
  });

  const go = (to: number) => {
    setError(undefined);
    create.reset();
    const next = steps[to];
    if (next) setStep(next);
  };
  const next = () => {
    if (step === 'name' && !name.trim()) return setError('Enter your name');
    if (step === 'username') {
      const checked = usernameSchema.safeParse(username);
      if (!checked.success) return setError(checked.error.issues[0]?.message);
      setUsername(checked.data);
    }
    if (step === 'age') {
      if (!adult) return setError('KTB is for people aged 18 or older.');
      return create.mutate(undefined, {
        onError: (failure) => {
          if (codeOf(failure) !== 'username_taken') return;
          setStep('username');
          setError(explain(failure));
        },
      });
    }
    feel.lock();
    go(index + 1);
  };
  const skippable = (step === 'goal' && !goal.trim()) || (step === 'photo' && !photo);
  const fields: Record<Step, ReactNode> = {
    name: <Field label="Name" value={name} onChangeText={setName} error={error} autoFocus autoComplete="name" textContentType="name" autoCapitalize="words" maxLength={60} returnKeyType="next" submitBehavior="submit" onSubmitEditing={next} />,
    username: <Field label="Username" value={username} onChangeText={setUsername} error={error} hint="3 to 20 letters, numbers or underscores." autoFocus autoComplete="username-new" autoCapitalize="none" autoCorrect={false} maxLength={20} returnKeyType="next" submitBehavior="submit" onSubmitEditing={next} />,
    units: (
      <View style={styles.group}>
        <Text look="label">Weight</Text>
        <Choices label="Weight" value={weight} onChange={setWeight} options={[{ value: 'kg', label: 'Kilograms (kg)' }, { value: 'lb', label: 'Pounds (lb)' }]} />
        <Text look="label">Length</Text>
        <Choices label="Length" value={length} onChange={setLength} options={[{ value: 'cm', label: 'Centimetres (cm)' }, { value: 'in', label: 'Inches (in)' }]} />
      </View>
    ),
    goal: <Field label="Goal" value={goal} onChangeText={setGoal} placeholder="Train three times a week" autoFocus maxLength={200} returnKeyType="next" submitBehavior="submit" onSubmitEditing={next} />,
    photo: <PhotoChoice name={name} photo={photo} onChange={setPhoto} />,
    age: <View style={styles.group}><SwitchRow title="I am 18 or older" value={adult} onChange={(on) => { setAdult(on); setError(undefined); }} last />{error ? <Text look="label" shade="danger" accessibilityLiveRegion="polite">{error}</Text> : null}</View>,
  };
  return (
    <View style={[styles.fill, { backgroundColor: colours.chalk, paddingTop: insets.top }]} onLayout={hideSplash}>
      <View style={styles.top}>{index > 0 ? <IconButton icon="arrow-left" label="Back" onPress={() => go(index - 1)} /> : null}</View>
      <KeyboardAwareScrollView bottomOffset={110} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <BarSteps step={index} steps={steps.length} />
        <Animated.View key={step} entering={FadeInRight.duration(220).reduceMotion(ReduceMotion.System)} exiting={FadeOutLeft.duration(140).reduceMotion(ReduceMotion.System)} style={styles.question}>
          <View style={styles.words}>
            <Text look="hero">{questions[step].title}</Text>
            <Text shade="soft">{questions[step].about}</Text>
          </View>
          {fields[step]}
          {create.error && codeOf(create.error) !== 'username_taken' ? <Notice tone="error">{explain(create.error)}</Notice> : null}
        </Animated.View>
      </KeyboardAwareScrollView>
      <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom - 4 }}>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16), backgroundColor: colours.chalk }]}>
          <Button size="big" look={skippable ? 'secondary' : 'primary'} busy={create.isPending} onPress={next}>{step === 'age' ? 'Start using KTB' : skippable ? 'Skip for now' : 'Continue'}</Button>
        </View>
      </KeyboardStickyView>
    </View>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { height: 48, paddingHorizontal: 10 },
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 26, overflow: 'hidden' },
  question: { gap: 22 },
  words: { gap: 8 },
  group: { gap: 12 },
  footer: { paddingHorizontal: 24, paddingTop: 10 },
});
