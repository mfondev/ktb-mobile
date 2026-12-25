import * as ImagePicker from 'expo-image-picker';
import type { PhotoFile } from '@/services/client';

/** Opens the phone's own photo picker. It needs no permission, because KTB only gets what the person picks. */
export async function choosePhoto(square = false): Promise<PhotoFile | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: square, ...(square ? { aspect: [1, 1] as [number, number] } : {}) });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? { uri: asset.uri, width: asset.width, height: asset.height } : null;
}
