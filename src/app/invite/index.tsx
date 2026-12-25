import * as Clipboard from 'expo-clipboard';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Share, StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { Loaded, Skeleton } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { showToast } from '@/components/ui/toast';
import { keys, useAct, useInviteLink, useProfile } from '@/features/data';
import { partnerLink, workoutLink } from '@/features/invite/links';
import { QrCode } from '@/features/invite/qr-code';
import { renewInviteLink } from '@/services/partners';

/** A code and a link, for a partner or for one workout. */
export default function Invite() {
  const { workout } = useLocalSearchParams<{ workout?: string }>();
  const link = useInviteLink();
  const { name } = useProfile();
  const renew = useAct(renewInviteLink, { refresh: [keys.inviteLink], done: 'New link made. The old one stopped working.' });
  const show = (url: string, title: string, about: string, message: string) => (
    <>
      <View style={styles.words}><Text look="hero">{title}</Text><Text shade="soft">{about}</Text></View>
      <QrCode value={url} label={`${title} as a QR code`} />
      <ButtonRow>
        <Button icon="share-2" onPress={() => void Share.share({ message: `${message} ${url}` })}>Share link</Button>
        <Button look="secondary" icon="copy" onPress={() => void Clipboard.setStringAsync(url).then(() => showToast('Link copied'))}>Copy</Button>
      </ButtonRow>
    </>
  );
  if (workout) return <Screen><Stack.Screen options={{ title: 'Workout invite' }} />{show(workoutLink(workout), 'Scan to join', 'Your partner opens the camera, points it here, and lands in this workout.', 'Lift with me on KTB:')}</Screen>;
  return (
    <Screen>
      <Loaded query={link} skeleton={<Skeleton block={300} />}>
        {({ token }) => (
          <>
            {show(partnerLink(token), 'Train with me', 'Let a friend scan this, or send the link. Whoever opens it becomes your partner straight away, so share it with people you know.', `${name} wants to train with you on KTB:`)}
            <Button look="quiet" icon="refresh-cw" busy={renew.isPending} onPress={() => Alert.alert('Make a new link?', 'The link and code that you shared before stop working.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Make a new one', onPress: () => renew.mutate() }])}>Make a new link</Button>
          </>
        )}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ words: { gap: 8 } });
