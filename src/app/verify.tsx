import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { CodeBoxes } from '@/components/ui/code-boxes';
import { Notice, SampleTag } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { showToast } from '@/components/ui/toast';
import { useCodeSent, useCodeWait } from '@/features/account/code-wait';
import { useAct } from '@/features/data';
import { codeOf, explain } from '@/lib/errors';
import { feel } from '@/lib/haptics';
import { logIn, requestCode } from '@/services/auth';
import { useLogin } from '@/stores/session';

export default function Verify() {
  const email = useCodeSent((state) => state.email);
  const left = useCodeWait();
  const [code, setCode] = useState('');
  const check = useAct((typed: string) => logIn(email, typed), {
    quiet: true,
    onDone: ({ token, has_profile }) => {
      feel.done();
      // The router swaps the login screens for the app by itself once there is a login.
      useLogin.getState().logIn(token, has_profile);
      router.replace('/');
    },
  });
  const again = useAct(() => requestCode(email), {
    onDone: () => {
      useCodeSent.setState({ at: Date.now() });
      setCode('');
      check.reset();
      showToast('A new code is on its way');
    },
  });
  const locked = codeOf(check.error) === 'code_locked';
  const type = (typed: string) => {
    if (check.isPending) return;
    if (check.isError && !locked) check.reset();
    setCode(typed);
    if (typed.length === 6) check.mutate(typed, { onError: (error) => { if (codeOf(error) === 'code_invalid') setCode(''); } });
  };
  const wrong = check.error && !locked ? explain(check.error) : undefined;
  return (
    <Screen gap={26} ownRoom>
      <View style={styles.words}>
        <Text look="hero">Enter your code</Text>
        <Text shade="soft">We sent it to {email || 'your email'}. It works for 10 minutes.</Text>
      </View>
      <CodeBoxes value={code} onChange={type} error={wrong} disabled={check.isPending || locked} />
      {locked ? <Notice tone="error">{explain(check.error)}</Notice> : null}
      {check.isPending ? <Text look="label" shade="soft" accessibilityLiveRegion="polite">Checking your code…</Text> : null}
      {__DEV__ ? <View style={styles.sample}><SampleTag>Sample code</SampleTag><Text look="strong" selectable>123456</Text></View> : null}
      <View style={styles.words}>
        <Button look="secondary" disabled={left > 0} busy={again.isPending} onPress={() => again.mutate()}>{left > 0 ? `Send a new code in ${left} s` : 'Send a new code'}</Button>
        <Button look="quiet" onPress={() => router.dismissTo('/login')}>Use a different email</Button>
      </View>
      <Text look="small" shade="soft">No email yet? Look in your spam or junk folder.</Text>
    </Screen>
  );
}
const styles = StyleSheet.create({ words: { gap: 8 }, sample: { flexDirection: 'row', alignItems: 'center', gap: 10 } });
