import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/components/ui/status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { showToast } from '@/components/ui/toast';
import { type CameraUse, cameraClosed, photoTaken } from '@/features/camera/take-photo';
import { useBodyPhotos } from '@/features/data';
import { usePrivateScreen } from '@/features/progress/private';
import { feel } from '@/lib/haptics';
import { leave } from '@/lib/leave';
import { choosePhoto } from '@/lib/photos';
import type { PhotoFile } from '@/services/client';
import { photoSource } from '@/services/photos';
import type { Pose } from '@/services/schemas';
import { useLogin } from '@/stores/session';
import { cameraColours } from '@/theme';

const says: Record<CameraUse, string> = {
  avatar: 'A photo of you', meal: 'Get the whole plate in view', scale: 'Get close to the numbers', body: 'Stand so that you match the faint outline', workout: 'A photo of this moment', chat: 'A photo for your partner', code: "Point at your partner's KTB code",
};
/** Photos for phones without a camera, such as a simulator. Only in development. */
const sampleOf = (use: CameraUse, pose: Pose): PhotoFile => (use === 'body' ? { uri: `sample:body-${pose}-2`, width: 600, height: 800 } : { uri: 'sample:meal-jollof', width: 800, height: 600 });

export default function CameraScreen() {
  const { use = 'chat', pose = 'front' } = useLocalSearchParams<{ use?: CameraUse; pose?: Pose }>();
  const insets = useSafeAreaInsets();
  const [permission, ask] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>(use === 'avatar' || use === 'body' ? 'front' : 'back');
  const [torch, setTorch] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const camera = useRef<CameraView>(null);
  const loggedIn = useLogin((state) => state.hasProfile);
  usePrivateScreen();
  useEffect(() => cameraClosed, []);

  const give = (photo: PhotoFile) => {
    // The one who asked must get the photo before this screen is gone.
    photoTaken(photo);
    leave();
  };
  const take = async () => {
    if (!camera.current || busy) return;
    setBusy(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.8 });
      feel.lock();
      give({ uri: photo.uri, width: photo.width, height: photo.height });
    } catch {
      showToast('The camera did not work. Choose a photo instead.', 'error');
      setBusy(false);
    }
  };
  const choose = async () => {
    const photo = await choosePhoto(use === 'avatar');
    if (photo) give(photo);
  };
  const scanned = useRef(false);
  /** Only KTB's own invites open. Any other code is ignored. */
  const scan = (data: string) => {
    const invite = /\/invite\/(partner|workout)\/([\w-]+)/.exec(data);
    if (!invite?.[1] || !invite[2] || scanned.current) return;
    scanned.current = true;
    feel.lock();
    router.replace(invite[1] === 'partner' ? { pathname: '/invite/partner/[token]', params: { token: invite[2] } } : { pathname: '/invite/workout/[token]', params: { token: invite[2] } });
  };
  const reads = use === 'code';
  const close = <IconButton icon="x" label="Close the camera" colour={cameraColours.white} fill={cameraColours.shade} onPress={leave} />;
  const others = reads ? null : (
    <>
      <Button look="secondary" icon="image" onPress={() => void choose()}>Choose a photo</Button>
      {__DEV__ ? <Button look="secondary" onPress={() => give(sampleOf(use, pose))}>Use sample photo</Button> : null}
    </>
  );
  if (!permission) return <View style={[styles.fill, styles.centre]}><ActivityIndicator color={cameraColours.white} /></View>;
  if (!permission.granted) return (
    <View style={[styles.fill, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 20) }]}>
      <ScreenStatusBar style="light" />
      <View style={styles.top}>{close}</View>
      <View style={styles.ask}>
        <Text look="title" style={styles.white}>{reads ? 'Scan with the camera?' : 'Take it with the camera?'}</Text>
        <Text style={styles.white}>{reads ? 'KTB reads the code and keeps no picture.' : use === 'body' ? 'KTB needs the camera for this. Body photos are private to you.' : 'KTB uses the camera only when you take a photo.'}</Text>
        {permission.canAskAgain ? <Button size="big" onPress={() => void ask()}>Continue</Button> : <Button size="big" onPress={() => void Linking.openSettings()}>Open phone settings</Button>}
        {others}
      </View>
    </View>
  );
  return (
    <View style={styles.fill}>
      <ScreenStatusBar style="light" />
      <CameraView ref={camera} style={StyleSheet.absoluteFill} facing={facing} enableTorch={torch} mirror={facing === 'front'} onCameraReady={() => setReady(true)} {...(reads ? { barcodeScannerSettings: { barcodeTypes: ['qr' as const] }, onBarcodeScanned: ({ data }: { data: string }) => scan(data) } : {})} />
      {use === 'body' && loggedIn ? <LastPose pose={pose} /> : null}
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        {close}
        <Text look="label" style={[styles.white, styles.says]}>{says[use]}</Text>
        {facing === 'back' ? <IconButton icon="flashlight" label={torch ? 'Light off' : 'Light on'} colour={cameraColours.white} fill={cameraColours.shade} filled={torch} onPress={() => setTorch(!torch)} /> : <View style={styles.blank} />}
      </View>
      {reads ? <View pointerEvents="none" style={styles.aim}><View style={styles.square} /></View> : <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 20) + 8 }]}>
        <View style={styles.controls}>
          <IconButton icon="image" label="Choose a photo" size={56} colour={cameraColours.white} fill={cameraColours.shade} onPress={() => void choose()} />
          <IconButton icon="camera" label="Take photo" size={84} iconSize={34} colour={cameraColours.black} fill={cameraColours.white} disabled={!ready || busy} onPress={() => void take()} />
          <IconButton icon="switch-camera" label="Turn the camera round" size={56} colour={cameraColours.white} fill={cameraColours.shade} onPress={() => { setTorch(false); setFacing(facing === 'back' ? 'front' : 'back'); }} />
        </View>
        {__DEV__ ? <Button look="secondary" onPress={() => give(sampleOf(use, pose))}>Use sample photo</Button> : null}
      </View>}
    </View>
  );
}

/** The last photo of the same pose, faintly, so that the new one lines up with it. */
function LastPose({ pose }: { pose: Pose }) {
  const last = useBodyPhotos().data?.filter((photo) => photo.pose === pose).sort((a, b) => b.taken_at.localeCompare(a.taken_at))[0];
  return last ? <Image source={photoSource(last.photo_id)} cachePolicy="none" contentFit="contain" pointerEvents="none" style={[StyleSheet.absoluteFill, styles.ghost]} accessibilityLabel="Your last photo, faintly" /> : null;
}
const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: cameraColours.black },
  centre: { alignItems: 'center', justifyContent: 'center' },
  white: { color: cameraColours.white },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  says: { flex: 1, textAlign: 'center' },
  blank: { width: 48 },
  ask: { flex: 1, justifyContent: 'flex-end', gap: 14, paddingHorizontal: 24 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, gap: 16 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ghost: { opacity: 0.3 },
  aim: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  square: { width: 240, height: 240, borderRadius: 28, borderWidth: 4, borderColor: cameraColours.white },
});
