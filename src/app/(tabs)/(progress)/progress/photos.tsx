import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import { Choices } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Photo } from '@/components/ui/photo';
import { Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';
import { Empty, Loaded } from '@/components/ui/state';
import { Text } from '@/components/ui/text';
import { takePhoto } from '@/features/camera/take-photo';
import { keys, useAct, useBodyPhotos, useProfile } from '@/features/data';
import { poses } from '@/features/progress/parts';
import { usePrivateScreen } from '@/features/progress/private';
import { noteAsk } from '@/features/workouts/asks';
import { showDate } from '@/lib/dates';
import { choosePhoto } from '@/lib/photos';
import type { PhotoFile } from '@/services/client';
import { uploadPhoto } from '@/services/photos';
import { noteBodyPhoto, removeBodyPhoto } from '@/services/progress';
import type { BodyPhoto, Pose } from '@/services/schemas';
import { useColours } from '@/theme';

/** Body photos. Nobody else can see them, and they stay covered for whoever wants that. */
export default function BodyPhotos() {
  const params = useLocalSearchParams<{ take?: string }>();
  const query = useBodyPhotos();
  const { time_zone: zone, hide_body_photos: hide } = useProfile();
  const colours = useColours();
  const [pose, setPose] = useState<Pose>('front');
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const covered = hide && !shown;
  const refresh = [keys.bodyPhotos];
  usePrivateScreen();
  const add = useAct((photo: PhotoFile) => uploadPhoto(photo, { purpose: 'body', pose }), { refresh, done: 'Photo saved. Only you can see it.' });
  const note = useAct(({ id, text }: { id: string; text: string }) => noteBodyPhoto(id, text.trim() || null), { refresh });
  const remove = useAct((id: string) => removeBodyPhoto(id), { refresh, done: 'Photo deleted' });
  const take = () => takePhoto('body', (photo) => add.mutate(photo), pose);
  const opened = useRef(false);
  const latest = useRef(take);
  useEffect(() => {
    latest.current = take;
  });
  useEffect(() => {
    if (!params.take || opened.current) return;
    opened.current = true;
    latest.current();
  }, [params.take]);
  const choose = async () => {
    const photo = await choosePhoto();
    if (photo) add.mutate(photo);
  };
  const actions = (photo: BodyPhoto) => (
    <View style={styles.actions}>
      {photo.note ? <Text>{photo.note}</Text> : null}
      <ButtonRow>
        <Button look="secondary" icon="sticky-note" onPress={() => noteAsk.ask({ title: 'Note for this photo', about: 'Only you can read it.', value: photo.note ?? '', max: 300 }, (text) => note.mutate({ id: photo.id, text }))}>{photo.note ? 'Change note' : 'Add note'}</Button>
        <Button look="secondary" icon="send-horizontal" onPress={() => router.push({ pathname: '/sheet/share-photo', params: { id: photo.id } })}>Share</Button>
      </ButtonRow>
      <Button look="danger" icon="trash-2" busy={remove.isPending && remove.variables === photo.id} onPress={() => Alert.alert('Delete this photo?', 'It is gone for good.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(photo.id) }])}>Delete photo</Button>
    </View>
  );
  return (
    <Screen footer={<ButtonRow><Button size="big" icon="camera" busy={add.isPending} onPress={take}>Take photo</Button><Button size="big" look="secondary" icon="image" onPress={() => void choose()}>Choose</Button></ButtonRow>}>
      <Choices label="Pose" value={pose} onChange={setPose} options={poses} />
      <Loaded query={query}>
        {(all) => {
          const list = all.filter((photo) => photo.pose === pose).sort((a, b) => b.taken_at.localeCompare(a.taken_at));
          if (!list.length) return <Empty art="photo" title={`No ${pose} photos yet`}>Only you can see these. The camera shows your last photo faintly, so that the next one lines up.</Empty>;
          if (covered) return <View style={styles.actions}><Notice>Your body photos are covered. This is set in Settings.</Notice><Button look="secondary" icon="eye" onPress={() => setShown(true)}>Show them now</Button></View>;
          return (
            <>
              {list.length > 1 ? <Button look="secondary" onPress={() => router.push({ pathname: '/progress/compare', params: { pose } })}>Compare two dates</Button> : null}
              {list.map((photo) => (
                <Section key={photo.id}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${pose} photo, ${showDate(photo.taken_at, zone)}`} accessibilityHint="Shows what you can do with it" accessibilityState={{ expanded: open === photo.id }} onPress={() => setOpen(open === photo.id ? null : photo.id)}>
                    <Photo id={photo.photo_id} secret alt="" style={styles.photo} />
                    <View style={styles.caption}><Text look="strong" style={styles.grow}>{showDate(photo.taken_at, zone)}</Text><Icon name={open === photo.id ? 'x' : 'ellipsis'} colour={colours.soft} /></View>
                  </Pressable>
                  {open === photo.id ? actions(photo) : null}
                </Section>
              ))}
            </>
          );
        }}
      </Loaded>
    </Screen>
  );
}
const styles = StyleSheet.create({ photo: { width: '100%', aspectRatio: 0.75, borderRadius: 16 }, caption: { flexDirection: 'row', alignItems: 'center', minHeight: 48 }, grow: { flex: 1 }, actions: { gap: 12 } });
