import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useColours } from '@/theme';
import { Icon } from './icon';
import { Text } from './text';

type Tone = 'good' | 'error';
interface Toast {
  id: number;
  text: string;
  tone: Tone;
}
const useToasts = create<{ toast: Toast | null }>(() => ({ toast: null }));
let count = 0;
/** A short message at the top of the screen, for something that has no place of its own. */
export function showToast(text: string, tone: Tone = 'good'): void {
  useToasts.setState({ toast: { id: (count += 1), text, tone } });
  AccessibilityInfo.announceForAccessibility(text);
}

export const hideToast = (): void => useToasts.setState({ toast: null });

export function ToastHost() {
  const toast = useToasts((state) => state.toast);
  const colours = useColours();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, toast.tone === 'error' ? 5000 : 2800);
    return () => clearTimeout(timer);
  }, [toast]);
  if (!toast) return null;
  return (
    <Animated.View key={toast.id} entering={FadeInUp.duration(220).reduceMotion(ReduceMotion.System)} exiting={FadeOutUp.duration(160).reduceMotion(ReduceMotion.System)} pointerEvents="box-none" style={[styles.place, { top: insets.top + 6 }]}>
      <Pressable accessibilityRole="alert" onPress={hideToast} style={[styles.toast, { backgroundColor: colours.ink }]}>
        <Icon name={toast.tone === 'error' ? 'circle-alert' : 'check'} colour={colours.chalk} size={20} weight={2.75} />
        <Text look="label" shade="chalk" style={styles.words}>{toast.text}</Text>
      </Pressable>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 24, maxWidth: 480 },
  words: { flexShrink: 1 },
});
