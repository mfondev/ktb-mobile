import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { radius, useColours } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

const icons: Record<'plain' | 'good' | 'error' | 'offline', IconName> = { plain: 'info', good: 'check', error: 'circle-alert', offline: 'cloud-off' };

/** A short message that stays where it is. It is read aloud when it appears. */
export function Notice({ children, tone = 'plain', quiet = false }: { children: string; tone?: keyof typeof icons; quiet?: boolean }) {
  const colours = useColours();
  // iOS has no live regions, so the words are announced by hand.
  useEffect(() => {
    if (!quiet && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(children);
  }, [children, quiet]);
  const line = tone === 'error' ? colours.danger : colours.edge;
  return (
    <View accessible accessibilityRole={tone === 'error' ? 'alert' : 'text'} accessibilityLiveRegion={quiet ? 'none' : 'polite'} style={[styles.notice, { borderLeftColor: line, backgroundColor: colours.sunken }]}>
      <Icon name={icons[tone]} size={20} colour={tone === 'error' ? colours.danger : colours.ink} />
      <Text look="label" style={styles.words}>{children}</Text>
    </View>
  );
}
/** Marks anything that is not real, so nobody takes a sample for their own data. */
export function SampleTag({ children = 'Sample data' }: { children?: string }) {
  const colours = useColours();
  return <View style={[styles.tag, { borderColor: colours.edge }]}><Text look="small" shade="soft" maxFontSizeMultiplier={1.4}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderLeftWidth: 5, borderRadius: radius.control },
  words: { flex: 1 },
  tag: { alignSelf: 'flex-start', borderWidth: 1, borderStyle: 'dashed', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
});
