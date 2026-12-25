import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';
import { cancelAnimation, Easing, useAnimatedReaction, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { feel } from '@/lib/haptics';
import { locksAt } from './scene';
import type { SceneValues } from './stage';

export const lastScene = 4;
const settle = { damping: 6, stiffness: 210, mass: 1 };
const holdTime = 1900;
const buzz = (step: number) => (step < 4 ? feel.light() : step < 8 ? feel.medium() : feel.heavy());

/** The physics of the intro: the drop, the knocks, the finger, and the lift. */
export function useLift({ reduceMotion, onScene, onLifted }: { reduceMotion: boolean; onScene: (scene: number) => void; onLifted: () => void }) {
  const p = useSharedValue(0);
  const grow = useSharedValue(reduceMotion ? 1 : 0);
  // The splash screen has the mark in the exact middle, so the bar starts from there.
  const above = useSharedValue(reduceMotion ? 0 : -0.08);
  const swing = useSharedValue(0);
  const lift = useSharedValue(0);
  const spin = useSharedValue(0);
  const flood = useSharedValue(0);
  const chalk = useSharedValue(0);
  /** Fades the drawing, for people who asked for less movement. */
  const veil = useSharedValue(1);
  const lifted = useSharedValue(false);
  /** The scene that the bar is on its way to. Quick taps count from here, so none of them is lost. */
  const aim = useSharedValue(0);
  const values = useMemo<SceneValues>(() => ({ p, grow, above, swing, lift, spin, flood, chalk }), [above, chalk, flood, grow, lift, p, spin, swing]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const knock = useCallback((size: number) => {
    'worklet';
    if (!reduceMotion) swing.set(withSequence(withTiming(size, { duration: 55 }), withSpring(0, settle)));
  }, [reduceMotion, swing]);

  /** Metal meets metal: a knock and a puff of chalk. */
  const land = useCallback((size: number) => {
    'worklet';
    knock(size);
    if (!reduceMotion) chalk.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) })));
  }, [chalk, knock, reduceMotion]);

  const landed = useCallback(() => feel.heavy(), []);
  const drop = useCallback(() => {
    if (reduceMotion) return;
    grow.set(withDelay(150, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })));
    above.set(withDelay(330, withSequence(
      withTiming(0.21, { duration: 420, easing: Easing.out(Easing.cubic) }),
      // Falling speeds up. The two short hops after it are the metal settling.
      withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }, (done) => {
        if (!done) return;
        land(30);
        scheduleOnRN(landed);
      }),
      withTiming(0.016, { duration: 85, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 85, easing: Easing.in(Easing.quad) }),
      withTiming(0.004, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    )));
  }, [above, grow, land, landed, reduceMotion]);

  // A plate that reaches its place knocks the bar, whichever way the finger is going.
  useAnimatedReaction(() => p.get(), (now, before) => {
    if (before === null || now === before) return;
    for (const at of [locksAt.red, locksAt.blue, locksAt.yellow]) {
      if (before < at && now >= at) {
        land(13);
        scheduleOnRN(feel.lock);
      } else if (before >= at && now < at) {
        knock(-5);
        scheduleOnRN(feel.light);
      }
    }
    if (Math.round(before) !== Math.round(now)) scheduleOnRN(onScene, Math.round(now));
  });
  useAnimatedReaction(() => (lifted.get() ? -1 : Math.floor(lift.get() * 12)), (step, before) => {
    if (before !== null && step > before && step > 0) scheduleOnRN(buzz, step);
  });

  const goTo = useCallback((scene: number, quick = false) => {
    'worklet';
    const target = Math.min(lastScene, Math.max(0, scene));
    aim.set(target);
    if (reduceMotion) {
      veil.set(withSequence(withTiming(0, { duration: 130 }), withTiming(1, { duration: 200 })));
      p.set(withDelay(130, withTiming(target, { duration: 0 })));
      return;
    }
    const far = Math.abs(target - p.get());
    p.set(withTiming(target, { duration: quick ? 650 + far * 650 : 700 + far * 900, easing: quick ? Easing.out(Easing.cubic) : Easing.inOut(Easing.cubic) }));
  }, [aim, p, reduceMotion, veil]);

  const finish = useCallback(() => {
    feel.done();
    // The colour needs a moment to fill the screen before the login screen takes over.
    timers.current.push(setTimeout(onLifted, reduceMotion ? 260 : 1050));
  }, [onLifted, reduceMotion]);
  const lockOut = useCallback(() => {
    'worklet';
    if (lifted.get()) return;
    lifted.set(true);
    if (reduceMotion) {
      veil.set(withSequence(withTiming(0, { duration: 120 }), withTiming(1, { duration: 140 })));
      lift.set(withDelay(120, withTiming(1, { duration: 0 })));
      flood.set(withDelay(120, withTiming(1, { duration: 0 })));
    } else {
      knock(-20);
      spin.set(withTiming(9, { duration: 1700, easing: Easing.out(Easing.cubic) }));
      flood.set(withDelay(120, withTiming(1, { duration: 760, easing: Easing.inOut(Easing.cubic) })));
    }
    scheduleOnRN(finish);
  }, [finish, flood, knock, lift, lifted, reduceMotion, spin, veil]);
  const hold = useCallback(() => {
    'worklet';
    if (lifted.get()) return;
    if (reduceMotion) return lockOut();
    lift.set(withTiming(1, { duration: holdTime * (1 - lift.get()), easing: Easing.inOut(Easing.quad) }, (done) => {
      if (done) lockOut();
    }));
  }, [lift, lifted, lockOut, reduceMotion]);
  const release = useCallback(() => {
    'worklet';
    if (lifted.get() || lift.get() === 0) return;
    const height = lift.get();
    // Let go early and it comes down gently. There is no failing here.
    lift.set(withTiming(0, { duration: 260 + 420 * height, easing: Easing.in(Easing.quad) }, (done) => {
      if (!done) return;
      land(6 + 14 * height);
      scheduleOnRN(feel.medium);
    }));
  }, [land, lift, lifted]);

  useEffect(() => {
    const waiting = timers.current;
    const listener = AppState.addEventListener('change', (state) => {
      // Nothing keeps moving in the background, and a hold that was cut off does not count.
      if (state !== 'active') release();
    });
    return () => {
      listener.remove();
      waiting.forEach(clearTimeout);
      Object.values(values).forEach(cancelAnimation);
    };
  }, [release, values]);
  return { values, veil, lifted, aim, drop, goTo, hold, release, lockOut };
}
