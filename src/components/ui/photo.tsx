import { Image, type ImageStyle } from 'expo-image';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import type { PlateColour } from '@/lib/shared';
import { photoSource } from '@/services/photos';
import { fonts, useColours } from '@/theme';
import { Text } from './text';

/** A photo from KTB. `alt` describes it. Body photos pass `secret`, so nothing keeps a copy on the disk. */
export function Photo({ id, alt, style, secret = false, fit = 'cover' }: { id: string; alt: string; style?: StyleProp<ImageStyle>; secret?: boolean; fit?: 'cover' | 'contain' }) {
  const { sunken } = useColours();
  return <Image source={photoSource(id)} alt={alt} accessibilityLabel={alt} contentFit={fit} transition={180} cachePolicy={secret ? 'none' : 'memory-disk'} style={[{ backgroundColor: sunken }, style]} />;
}

/** Someone's photo or first letter, inside a ring of their plate colour. */
export function Avatar({ name, colour, photo, size = 40, style }: { name: string; colour: PlateColour; photo: string | null; size?: number; style?: StyleProp<ViewStyle> }) {
  const colours = useColours();
  const ring = Math.max(2, Math.round(size / 14));
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: colours.plate[colour] }, style]}>
      {photo ? (
        <Image source={photoSource(photo)} style={{ width: size - ring * 2, height: size - ring * 2, borderRadius: size / 2 }} contentFit="cover" />
      ) : (
        <Text style={{ color: colours.onPlate[colour], fontFamily: fonts.heading, fontSize: size * 0.42, lineHeight: size * 0.54 }} allowFontScaling={false}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({ avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' } });
