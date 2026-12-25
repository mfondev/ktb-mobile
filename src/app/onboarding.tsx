import { router, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/components/ui/status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, type SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Stage, useSceneKit } from '@/features/onboarding/stage';
import { lastScene, useLift } from '@/features/onboarding/use-lift';
import { leave } from '@/lib/leave';
import { hideSplash } from '@/lib/splash';
import { usePreferences } from '@/stores/preferences';
import { useAccess, useColours, useIsDark } from '@/theme';

export const scenes = [
  { title: 'Nobody should lift alone.', line: 'Swipe to load the bar.', shows: 'An empty barbell drops onto its stands, bends and settles.' },
  { title: 'You post the set. They match it.', line: '10 reps or 7 of 10, you both see it live.', shows: 'Red plates lock onto the bar. It opens into a bar that two people fill: one reaches 10 and the other stops at 7.' },
  { title: "See how far you've come.", line: 'Weight, photos and measurements, private to you.', shows: 'Blue plates lock on. The marks on the bar stretch into a weight chart.' },
  { title: 'Different plate. Same goal.', line: 'Snap your food and get a calorie estimate.', shows: 'A yellow plate turns into a dinner of jollof rice, plantain and chicken, with 520 to 800 calories.' },
  { title: 'Ready? Hold to lift.', line: 'Press and hold anywhere.', shows: 'The loaded barbell lies on the floor.' },
] as const;

/** The words of one scene. They stand still while the scene is on, and fade while the bar is moving. */
function Words({ index, p, lift, bottom }: { index: number; p: SharedValue<number>; lift: SharedValue<number>; bottom: number }) {
  const { height, width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const scene = scenes[index] ?? scenes[0];
  const last = index === lastScene;
  const style = useAnimatedStyle(() => {
    const away = p.get() - index;
    const seen = interpolate(Math.abs(away), [0.12, 0.4], [1, 0], 'clamp') * (last ? interpolate(lift.get(), [0.05, 0.3], [1, 0], 'clamp') : 1);
    return { opacity: seen, transform: [{ translateX: -away * 26 }] };
  });
  return (
    <Animated.View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.words, last ? { top: Math.max(height * 0.16, top + 56) } : { bottom, minHeight: height * 0.325 - bottom }, style]}>
      <Text look="hero" maxFontSizeMultiplier={1.2} style={[width < 350 && styles.narrow, last && styles.centred]}>{scene.title}</Text>
      <Text shade="soft" maxFontSizeMultiplier={1.4} style={[styles.line, last && styles.centred]}>{scene.line}</Text>
    </Animated.View>
  );
}

export default function Onboarding() {
  const { again } = useLocalSearchParams<{ again?: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colours = useColours();
  const dark = useIsDark();
  const reduceMotion = useAccess((state) => state.reduceMotion);
  const finishIntro = usePreferences((state) => state.finishIntro);
  const [scene, setScene] = useState(0);
  const [flooded, setFlooded] = useState(false);
  const kit = useSceneKit();

  const finish = useCallback((lifted: boolean) => {
    finishIntro();
    if (again) leave();
    else router.replace(lifted ? { pathname: '/login', params: { lifted: '1' } } : '/login');
  }, [again, finishIntro]);
  const onLifted = useCallback(() => finish(true), [finish]);
  const { values, veil, lifted, aim, drop, goTo, hold, release, lockOut } = useLift({ reduceMotion, onScene: setScene, onLifted });
  const started = useSharedValue(0);

  const ready = kit !== null;
  useEffect(() => {
    if (!ready) return;
    hideSplash();
    drop();
  }, [drop, ready]);

  const gesture = useMemo(() => {
    const swipe = Gesture.Pan().withTestId('swipe').activeOffsetX([-12, 12]).failOffsetY([-60, 60])
      .onStart(() => {
        if (values.lift.get() < 0.2) release();
        started.set(values.p.get());
      })
      .onUpdate(({ translationX }) => {
        if (reduceMotion || lifted.get() || values.lift.get() > 0.2) return;
        const next = started.get() - translationX / width;
        // Past either end the scene still gives a little, so it is clear that there is nothing more.
        values.p.set(next < 0 ? 0 : next > lastScene ? lastScene : next);
      })
      .onEnd(({ translationX, velocityX }) => {
        if (lifted.get() || values.lift.get() > 0.2) return;
        const from = Math.round(started.get());
        const far = Math.abs(translationX) > width * 0.33 || Math.abs(velocityX) > 450;
        goTo(far ? from - Math.sign(translationX) : from, !reduceMotion);
      });
    const press = Gesture.LongPress().withTestId('hold').minDuration(110).maxDistance(60).shouldCancelWhenOutside(false)
      .onStart(() => {
        if (values.p.get() > lastScene - 0.02) hold();
      })
      .onFinalize(() => release());
    // Without a limit a quick swipe would count as a tap too, and move two scenes.
    const tap = Gesture.Tap().withTestId('tap').maxDuration(240).maxDistance(10).onEnd((_event, ok) => {
      if (ok && aim.get() < lastScene) goTo(aim.get() + 1);
    });
    return Gesture.Simultaneous(swipe, press, tap);
  }, [aim, goTo, hold, lifted, reduceMotion, release, started, values, width]);

  const move = (by: 1 | -1) => {
    const next = Math.min(lastScene, Math.max(0, aim.get() + by));
    goTo(next);
    const { title, line } = scenes[next] ?? scenes[0];
    AccessibilityInfo.announceForAccessibility(`${title} ${line}`);
  };
  const faded = useAnimatedStyle(() => ({ opacity: veil.get() }));
  // The status bar must stay readable when the lift floods the wall with the opposite colour.
  useAnimatedReaction(() => values.flood.get() > 0.45, (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(setFlooded, now);
  });
  const controls = useAnimatedStyle(() => ({ opacity: interpolate(values.flood.get(), [0, 0.4], [1, 0], 'clamp') }));
  const buttonSpace = Math.max(insets.bottom, 16) + 56 + 20;
  const current = scenes[scene] ?? scenes[0];
  return (
    <View style={[styles.fill, { backgroundColor: colours.chalk }]}>
      <ScreenStatusBar style={dark !== flooded ? 'light' : 'dark'} />
      <GestureDetector gesture={gesture}>
        <View
          testID="intro"
          style={styles.fill}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`${current.title} ${scene === lastScene ? 'Double tap to lift the bar.' : current.line}`}
          accessibilityHint={scene === lastScene ? undefined : 'Swipe up or down to move between the five steps.'}
          accessibilityValue={{ text: `Step ${scene + 1} of ${scenes.length}. ${current.shows}` }}
          accessibilityActions={[{ name: 'increment', label: 'Next step' }, { name: 'decrement', label: 'Step back' }, { name: 'activate', label: scene === lastScene ? 'Lift the bar' : 'Next step' }]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'decrement') move(-1);
            else if (nativeEvent.actionName === 'activate' && scene === lastScene) {
              if (reduceMotion) lockOut();
              else hold();
            } else move(1);
          }}>
          <Animated.View style={[styles.fill, faded]}>{kit ? <Stage kit={kit} values={values} /> : null}</Animated.View>
          {scenes.map(({ title }, index) => <Words key={title} index={index} p={values.p} lift={values.lift} bottom={buttonSpace} />)}
        </View>
      </GestureDetector>
      <Animated.View style={[styles.skip, { top: insets.top + 4 }, controls]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Skip the intro" hitSlop={8} onPress={() => finish(false)} style={styles.skipButton}>
          <Text look="label" maxFontSizeMultiplier={1.5}>{again ? 'Close' : 'Skip'}</Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={[styles.start, { paddingBottom: Math.max(insets.bottom, 16) }, controls]}>
        <Button size="big" onPress={() => finish(false)}>{again ? 'Back to settings' : 'Get started'}</Button>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  words: { position: 'absolute', left: 24, right: 24, gap: 8 },
  // Two lines on the narrowest phones as well, so that the words never reach the plates.
  narrow: { fontSize: 31, lineHeight: 34 },
  line: { fontSize: 18, lineHeight: 25 },
  centred: { textAlign: 'center' },
  skip: { position: 'absolute', right: 12 },
  skipButton: { minHeight: 48, minWidth: 60, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  start: { position: 'absolute', left: 24, right: 24, bottom: 0 },
});
