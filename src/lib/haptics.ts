import * as Haptics from 'expo-haptics';

/** A phone without a vibration motor is not a problem worth telling anyone about. */
const quiet = (work: Promise<void>): void => void work.catch(() => undefined);

/** Vibrations, named after what happens. Use one only when something meaningful does. */
export const feel = {
  /** A number moved one step. */
  tick: () => quiet(Haptics.selectionAsync()),
  /** A set was saved, or a plate locked into place. */
  lock: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)),
  /** The partner did something. Softer than your own set. */
  partner: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)),
  light: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Something with real weight landed. */
  heavy: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  done: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  wrong: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
