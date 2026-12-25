import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/components/ui/status-bar';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Notice, SampleTag } from '@/components/ui/notice';
import { Text } from '@/components/ui/text';
import { useCodeSent } from '@/features/account/code-wait';
import { LiftedBar } from '@/features/account/loaded-bar';
import { useAct } from '@/features/data';
import { codeOf, explain } from '@/lib/errors';
import { emailSchema } from '@/lib/shared';
import { hideSplash } from '@/lib/splash';
import { requestCode } from '@/services/auth';
import { useLogin } from '@/stores/session';
import { useColours, useIsDark } from '@/theme';

const schema = z.object({ email: z.string().trim().toLowerCase().pipe(emailSchema) });

export default function Login() {
  const { lifted } = useLocalSearchParams<{ lifted?: string }>();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colours = useColours();
  const dark = useIsDark();
  const expired = useLogin((state) => state.expired);
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { email: useCodeSent.getState().email } });
  const send = useAct(requestCode, { quiet: true });
  const submit = handleSubmit(({ email }) => {
    send.mutate(email, {
      onSuccess: () => {
        useCodeSent.setState({ email, at: Date.now() });
        router.push('/verify');
      },
      // A code that is still on its way works, so there is no reason to stop here.
      onError: (error) => {
        if (codeOf(error) !== 'code_wait') return;
        if (useCodeSent.getState().email !== email) useCodeSent.setState({ email, at: Date.now() });
        router.push('/verify');
      },
    });
  });
  const error = send.error && codeOf(send.error) !== 'code_wait' ? explain(send.error) : null;
  const enter = (order: number) => FadeInDown.delay((lifted ? 330 : 0) + order * 45).duration(260).reduceMotion(ReduceMotion.System);
  return (
    <View style={[styles.fill, { backgroundColor: colours.chalk }]} onLayout={hideSplash}>
      <ScreenStatusBar style={dark ? 'dark' : 'light'} />
      <KeyboardAwareScrollView bottomOffset={96} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} bounces={false}>
        <LiftedBar fromIntro={Boolean(lifted)} height={Math.round(Math.max(190, height * 0.33))} />
        <View style={styles.form}>
          <Animated.View entering={enter(0)} style={styles.words}>
            <Text look="hero">Log in or join</Text>
            <Text shade="soft">We email you a 6-digit code. There is no password.</Text>
          </Animated.View>
          {expired ? <Notice>You were logged out to keep your account safe. Your workouts are still here.</Notice> : null}
          <Animated.View entering={enter(1)} style={styles.words}>
            <Controller
              control={control}
              name="email"
              render={({ field, fieldState }) => (
                <Field label="Email" testID="email" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message ?? error ?? undefined} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" returnKeyType="go" onSubmitEditing={() => void submit()} />
              )}
            />
            <Button size="big" busy={send.isPending} onPress={() => void submit()}>Email me a code</Button>
          </Animated.View>
          <Animated.View entering={enter(2)} style={styles.words}>
            {__DEV__ ? <View style={styles.sample}><SampleTag>Sample login</SampleTag><Text look="small" shade="soft" style={styles.fill}>ada@example.com has a full account. Any other email makes a new one. The code is 123456.</Text></View> : null}
            <Text look="small" shade="soft">By going on, you agree to the <Link href="/terms" style={[styles.link, { color: colours.ink }]}>terms</Link> and the <Link href="/privacy" style={[styles.link, { color: colours.ink }]}>privacy notice</Link>.</Text>
          </Animated.View>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1 },
  form: { paddingHorizontal: 24, paddingTop: 26, gap: 24 },
  words: { gap: 12 },
  sample: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  link: { textDecorationLine: 'underline' },
});
