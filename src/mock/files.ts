import { File, Paths } from 'expo-file-system';
import { newId } from '@/lib/ids';
import type { ImageSourcePropType } from 'react-native';

/** The drawings that stand in for photos in the sample data. */
const samples: Record<string, ImageSourcePropType> = {
  'body-front-0': require('@/assets/samples/body-front-0.png'), 'body-front-1': require('@/assets/samples/body-front-1.png'), 'body-front-2': require('@/assets/samples/body-front-2.png'),
  'body-side-0': require('@/assets/samples/body-side-0.png'), 'body-side-1': require('@/assets/samples/body-side-1.png'), 'body-side-2': require('@/assets/samples/body-side-2.png'),
  'body-back-0': require('@/assets/samples/body-back-0.png'), 'body-back-1': require('@/assets/samples/body-back-1.png'), 'body-back-2': require('@/assets/samples/body-back-2.png'),
  'meal-jollof': require('@/assets/samples/meal-jollof.png'), 'meal-egusi': require('@/assets/samples/meal-egusi.png'),
};

/** Copies a photo into the app's own private folder, because the camera's copy can disappear. */
export function keepFile(uri: string): string {
  const name = `ktb-${newId()}.jpg`;
  new File(uri).copySync(new File(Paths.document, name));
  return name;
}
export function dropFile(name: string): void {
  if (name.startsWith('sample:')) return;
  const file = new File(Paths.document, name);
  if (file.exists) file.delete();
}
export function fileSource(name: string): ImageSourcePropType | undefined {
  return name.startsWith('sample:') ? samples[name.slice(7)] : { uri: new File(Paths.document, name).uri };
}
