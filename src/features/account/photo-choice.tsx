import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Button, ButtonRow } from '@/components/ui/button';
import { Avatar } from '@/components/ui/photo';
import { takePhoto } from '@/features/camera/take-photo';
import { choosePhoto } from '@/lib/photos';
import type { PhotoFile } from '@/services/client';
import { previewOf } from '@/services/photos';

/** A profile photo from the camera or the photo library, before it is saved. `bare` leaves out the round placeholder. */
export function PhotoChoice({ name, photo, onChange, bare = false }: { name: string; photo: PhotoFile | null; onChange: (photo: PhotoFile | null) => void; bare?: boolean }) {
  const choose = async () => {
    const chosen = await choosePhoto(true);
    if (chosen) onChange(chosen);
  };
  return (
    <View style={styles.wrap}>
      {photo ? <Image source={previewOf(photo)} style={styles.photo} accessibilityLabel="Your new photo" /> : bare ? null : <Avatar name={name} colour="red" photo={null} size={132} />}
      <ButtonRow>
        <Button look="secondary" icon="image" onPress={() => void choose()}>{photo ? 'Choose another' : 'Choose a photo'}</Button>
        <Button look="secondary" icon="camera" onPress={() => takePhoto('avatar', onChange)}>Camera</Button>
      </ButtonRow>
      {photo ? <Button look="quiet" onPress={() => onChange(null)}>Remove photo</Button> : null}
    </View>
  );
}
const styles = StyleSheet.create({ wrap: { gap: 18, alignItems: 'center' }, photo: { width: 132, height: 132, borderRadius: 66 } });
