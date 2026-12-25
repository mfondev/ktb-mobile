import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/ui/button';
import { useColours } from '@/theme';

const CloseButton = () => <IconButton icon="chevron-down" label="Close. The workout stays open." onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />;

/** The screen around a workout. The footer stays under the thumb while everything else scrolls. */
export function Frame({ children, header, footer }: { children: ReactNode; header?: ReactNode; footer?: ReactNode }) {
  const colours = useColours();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: colours.chalk, paddingTop: insets.top }]}>
      <View style={styles.header}><CloseButton />{header}</View>
      <ScrollView contentContainerStyle={[styles.content, footer ? null : { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14), backgroundColor: colours.surface, borderTopColor: colours.line }]}>{footer}</View> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, minHeight: 52 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24, gap: 20, flexGrow: 1 },
  footer: { paddingHorizontal: 20, paddingTop: 14, gap: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
