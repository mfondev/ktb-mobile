import { useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { Choices } from '@/components/ui/chips';
import { Avatar } from '@/components/ui/photo';
import { Row, Section, SwitchRow } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { keys, useAct, useProfile } from '@/features/data';
import { forget } from '@/lib/keep';
import { workoutStore } from '@/lib/offline/store';
import { logOut, logOutEverywhere } from '@/services/auth';
import { exportData, type ProfileChange, updateMe } from '@/services/users';
import { usePreferences } from '@/stores/preferences';
import { useLogin } from '@/stores/session';

export default function Settings() {
  const me = useProfile();
  const client = useQueryClient();
  const theme = usePreferences((state) => state.theme);
  const chooseTheme = usePreferences((state) => state.chooseTheme);
  const change = useAct((part: ProfileChange) => updateMe(part), { refresh: [keys.me] });
  const download = useAct(async () => {
    const data = await exportData();
    const file = new File(Paths.cache, 'ktb-data.json');
    if (file.exists) file.delete();
    file.create();
    file.write(JSON.stringify(data, null, 2));
    try {
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Your KTB data' });
    } finally {
      // A copy of everything about a person must not stay behind in the cache.
      if (file.exists) file.delete();
    }
  });
  const leave = (everywhere: boolean) => {
    const end = async () => {
      // Logging out must always work on this phone, even when the server cannot be told.
      await (everywhere ? logOutEverywhere() : logOut()).catch(() => undefined);
      forget('me');
      client.clear();
      useLogin.getState().logOut();
    };
    const unsent = workoutStore().sets(me.id).filter((set) => !set.sent && !set.refused).length;
    Alert.alert(everywhere ? 'Log out on every phone?' : 'Log out?', unsent ? `${unsent} ${unsent === 1 ? 'set has' : 'sets have'} not been sent yet. They stay on this phone and go out when you log in again.` : undefined, [{ text: 'Stay', style: 'cancel' }, { text: 'Log out', style: 'destructive', onPress: () => void end() }]);
  };
  return (
    <Screen>
      <Section><Row title={me.name} about={`@${me.username}`} start={<Avatar name={me.name} colour={me.plate_colour} photo={me.avatar_id} size={60} />} hint="Changes your profile" onPress={() => router.push('/settings/profile')} last /></Section>
      <Section title="Units">
        <Choices label="Weight" value={me.weight_unit} onChange={(weight_unit) => change.mutate({ weight_unit })} options={[{ value: 'kg', label: 'Kilograms' }, { value: 'lb', label: 'Pounds' }]} />
        <Choices label="Length" value={me.length_unit} onChange={(length_unit) => change.mutate({ length_unit })} options={[{ value: 'cm', label: 'Centimetres' }, { value: 'in', label: 'Inches' }]} />
        <Text look="small" shade="soft">Your saved numbers do not change. Only how they are shown does.</Text>
      </Section>
      <Section title="Look"><Choices label="Light or dark" value={theme} onChange={chooseTheme} options={[{ value: 'system', label: 'Like the phone', icon: 'smartphone' }, { value: 'light', label: 'Light', icon: 'sun' }, { value: 'dark', label: 'Dark', icon: 'moon' }]} /></Section>
      <Section title="Hide">
        <SwitchRow title="Hide my weight" about="On Today and Progress" value={me.hide_weight} disabled={change.isPending} onChange={(hide_weight) => change.mutate({ hide_weight })} />
        <SwitchRow title="Hide calories" about="Meals show foods without numbers" value={me.hide_calories} disabled={change.isPending} onChange={(hide_calories) => change.mutate({ hide_calories })} />
        <SwitchRow title="Cover body photos" about="Until you tap to see them" value={me.hide_body_photos} disabled={change.isPending} onChange={(hide_body_photos) => change.mutate({ hide_body_photos })} last />
      </Section>
      <Section title="Privacy">
        <SwitchRow title="AI estimates" about="Sends meal words and photos, and scale photos, to an AI service" value={me.ai_consent_at !== null} disabled={change.isPending} onChange={(ai_consent) => change.mutate({ ai_consent })} />
        {Platform.OS === 'ios' ? <Row title="Apple Health" about="Sample data for now" icon="heart-pulse" onPress={() => router.push('/health')} /> : null}
        <Row title="Blocked people" icon="ban" onPress={() => router.push('/settings/blocked')} />
        <Row title="Download my data" about={download.isPending ? 'Getting it ready' : 'Everything KTB keeps about you, as a file'} icon="download" onPress={() => { if (!download.isPending) download.mutate(); }} />
        <Row title="Privacy notice" icon="shield" onPress={() => router.push('/privacy')} />
        <Row title="Terms" icon="info" onPress={() => router.push('/terms')} last />
      </Section>
      <Section title="KTB">
        <Row title="Watch intro again" icon="rotate-ccw" onPress={() => router.push({ pathname: '/onboarding', params: { again: '1' } })} last={!__DEV__} />
        {__DEV__ ? <Row title="Developer menu" about="Only in development" icon="wrench" onPress={() => router.push('/dev')} last /> : null}
      </Section>
      <Section title="Account">
        <Row title="Log out" icon="log-out" onPress={() => leave(false)} />
        <Row title="Log out on every phone" icon="smartphone" onPress={() => leave(true)} />
        <Row title="Delete account" icon="trash-2" danger onPress={() => router.push('/settings/delete')} last />
      </Section>
    </Screen>
  );
}
