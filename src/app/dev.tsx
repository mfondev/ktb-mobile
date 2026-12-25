import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Row, Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { showToast } from '@/components/ui/toast';
import { useHealthChoice } from '@/features/health/use-health';
import { healthAnswer, setHealthAnswer } from '@/mock/health';
import { resetSamples } from '@/mock/reset';
import { useDev } from '@/stores/dev';
import { useLogin } from '@/stores/session';

/** Forces the states that are hard to meet by chance. A release build has no way to open this. */
export default function DeveloperMenu() {
  const dev = useDev();
  const client = useQueryClient();
  const [health, setHealth] = useState(healthAnswer());
  if (!__DEV__) return <Redirect href="/" />;
  const change = (part: Parameters<typeof dev.set>[0]) => {
    dev.set(part);
    // Everything is asked for again, so that the new state is visible at once.
    void client.resetQueries();
  };
  return (
    <Screen>
      <Text shade="soft">These states last until you close the app.</Text>
      <Section title="Connection"><Choices label="Connection" value={dev.network} onChange={(network) => change({ network })} options={[{ value: 'normal', label: 'Normal' }, { value: 'slow', label: 'Slow' }, { value: 'offline', label: 'Offline' }]} /></Section>
      <Section title="Answers"><Choices label="Answers" value={dev.answer} onChange={(answer) => change({ answer })} options={[{ value: 'normal', label: 'Normal' }, { value: 'empty', label: 'Empty' }, { value: 'error', label: 'Error' }]} /></Section>
      <Section title="Sample partner"><Choices label="Sample partner" value={dev.partner} onChange={(partner) => dev.set({ partner })} options={[{ value: 'normal', label: 'Normal' }, { value: 'away', label: 'Disconnected' }, { value: 'leaves', label: 'Leaves' }]} /></Section>
      <Section title="Apple Health"><Choices label="Apple Health" value={health} onChange={(answer) => { setHealthAnswer(answer); setHealth(answer); void client.resetQueries({ queryKey: ['health'] }); }} options={[{ value: 'normal', label: 'Normal' }, { value: 'none', label: 'No data' }, { value: 'unavailable', label: 'Not available' }]} /></Section>
      <Section title="Login">
        <Row title="Let the login expire" about="The next request sends you back to the login screen" icon="lock" onPress={() => { router.dismissTo('/today'); dev.set({ loginExpired: true }); void client.invalidateQueries(); }} last />
      </Section>
      <Section title="Sample data">
        <Button look="danger" icon="rotate-ccw" onPress={() => Alert.alert('Reset all sample data?', 'Everything that you added is gone, and you are logged out.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: () => {
          // This menu is open to people who are logged out as well, so it would stay on top of the login screen.
          router.dismissTo('/today');
          resetSamples();
          useHealthChoice.setState(useHealthChoice.getInitialState());
          useLogin.getState().logOut();
          client.clear();
          showToast('Sample data is back to the start');
        } }])}>Reset all sample data</Button>
      </Section>
    </Screen>
  );
}
