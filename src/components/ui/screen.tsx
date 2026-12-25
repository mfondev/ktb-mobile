import { useHeaderHeight } from 'expo-router/react-navigation';
import { type ReactNode, useState } from 'react';
import { Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useColours } from '@/theme';
import { Text } from './text';

interface ScreenProps {
  children: ReactNode;
  /** Stays at the bottom, within reach of a thumb, and moves up with the keyboard. */
  footer?: ReactNode;
  /** Runs on a pull. The wheel turns only for a pull, never for a refresh that KTB does by itself. */
  onRefresh?: () => Promise<unknown>;
  gap?: number;
  /**
   * Leaves room for the header by itself. For a screen that takes the keyboard at once: iOS then sometimes
   * forgets its own room, and the top of the page ends up behind the header.
   */
  ownRoom?: boolean;
}
/** A scrolling screen. The field in use is always kept above the keyboard. */
export function Screen({ children, footer, onRefresh, gap = space.xxl, ownRoom = false }: ScreenProps) {
  const room = useHeaderRoom();
  const colours = useColours();
  const insets = useSafeAreaInsets();
  const [pulling, setPulling] = useState(false);
  const pull = () => {
    setPulling(true);
    void onRefresh?.().finally(() => setPulling(false));
  };
  // Above the tab bar the safe area ends exactly where the bar begins, so the button needs its own room.
  const overTabs = insets.bottom > 50;
  return (
    <View style={[styles.fill, { backgroundColor: colours.chalk }]}>
      <KeyboardAwareScrollView
        contentInsetAdjustmentBehavior={ownRoom ? 'never' : 'automatic'}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bottomOffset={footer ? 110 : 24}
        refreshControl={onRefresh ? <RefreshControl refreshing={pulling} onRefresh={pull} tintColor={colours.ink} /> : undefined}
        contentContainerStyle={[styles.content, ownRoom ? { paddingTop: room + space.md } : null, { gap, paddingBottom: (footer ? space.xl : insets.bottom + space.huge) }]}>
        {children}
      </KeyboardAwareScrollView>
      {footer ? (
        <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom - 8 }}>
          <View style={[styles.footer, { backgroundColor: colours.chalk, borderTopColor: colours.line, paddingBottom: overTabs ? insets.bottom + space.md : Math.max(insets.bottom, space.md) }]}>{footer}</View>
        </KeyboardStickyView>
      ) : null}
    </View>
  );
}

/** The inside of a native sheet. Its height follows its contents, so nothing in it may use `flex: 1`. */
export function SheetBody({ children, gap = space.lg }: { children: ReactNode; gap?: number }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.sheet, { gap, paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? space.sm : space.lg) + space.md }]}>{children}</View>;
}
/** A tall sheet with a title, a list that scrolls, and an action that stays in reach. */
export function SheetScroll({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const colours = useColours();
  return (
    <View style={[styles.fill, { backgroundColor: colours.surface }]}>
      <KeyboardAwareScrollView bottomOffset={footer ? 110 : 24} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.xl, paddingTop: space.xxl, paddingBottom: space.xxl + (footer ? 0 : insets.bottom), gap: space.xl }}>
        <Text look="title">{title}</Text>
        {children}
      </KeyboardAwareScrollView>
      {footer ? <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}><View style={{ paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: Math.max(insets.bottom, space.lg), backgroundColor: colours.surface, gap: space.sm }}>{footer}</View></KeyboardStickyView> : null}
    </View>
  );
}
/** The room to leave for the header. Only on iPhone does a screen go on behind it. */
export function useHeaderRoom(): number {
  const height = useHeaderHeight();
  return Platform.OS === 'ios' ? height : 0;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: space.xl, paddingTop: space.md },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  sheet: { paddingHorizontal: space.xl, paddingTop: 30 },
});
