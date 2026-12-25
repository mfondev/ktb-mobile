import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { floodColour } from '@/features/onboarding/colours';
import { barPlace, type SceneState } from '@/features/onboarding/scene';
import { StillScene, useSceneKit } from '@/features/onboarding/stage';
import { useAccess, useIsDark } from '@/theme';

const lifted: SceneState = { p: 4, grow: 1, above: 0, swing: 0, lift: 1, spin: 0, flood: 1, chalk: 0 };

/** The top of the login screen: the bar that was just lifted, still in the air. After the intro it carries on from the last frame. */
export function LiftedBar({ fromIntro, height }: { fromIntro: boolean; height: number }) {
  const { width, height: screen } = useWindowDimensions();
  const kit = useSceneKit();
  const dark = useIsDark();
  const reduceMotion = useAccess((state) => state.reduceMotion);
  const moves = fromIntro && !reduceMotion;
  const open = useSharedValue(moves ? 0 : 1);
  useEffect(() => open.set(withDelay(60, withTiming(1, { duration: 520, easing: Easing.bezier(0.3, 0, 0.1, 1) }))), [open]);
  const barY = barPlace(lifted, width, screen).y;
  const band = useAnimatedStyle(() => ({ height: screen + (height - screen) * open.get() }));
  const scene = useAnimatedStyle(() => ({ transform: [{ translateY: (height * 0.56 - barY) * open.get() }] }));
  return (
    <View style={{ height }} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[styles.band, { backgroundColor: floodColour(dark) }, band]}>
        <Animated.View style={[{ width, height: screen }, scene]}>{kit ? <StillScene kit={kit} state={lifted} /> : null}</Animated.View>
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({ band: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' } });
