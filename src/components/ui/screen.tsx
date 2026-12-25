import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useColours } from '@/theme';

interface ScreenProps {
  children: ReactNode;
  /** Stays at the bottom, within reach of a thumb, and moves up with the keyboard. */
  footer?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  gap?: number;
}
/** A scrolling screen. The field in use is always kept above the keyboard. */
export function Screen({ children, footer, onRefresh, refreshing = false, gap = space.xxl }: ScreenProps) {
  const colours = useColours();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: colours.chalk }]}>
      <KeyboardAwareScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bottomOffset={footer ? 110 : 24}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colours.ink} /> : undefined}
        contentContainerStyle={[styles.content, { gap, paddingBottom: (footer ? space.xl : insets.bottom + space.huge) }]}>
        {children}
      </KeyboardAwareScrollView>
      {footer ? (
        <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom - 8 }}>
          <View style={[styles.footer, { backgroundColor: colours.chalk, borderTopColor: colours.line, paddingBottom: Math.max(insets.bottom, space.md) }]}>{footer}</View>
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
export { useHeaderHeight };

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: space.xl, paddingTop: space.md },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  sheet: { paddingHorizontal: space.xl, paddingTop: 30 },
});
