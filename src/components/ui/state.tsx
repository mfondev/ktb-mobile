import type { UseQueryResult } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Art, type ArtName } from '@/components/art';
import { explain, isOffline } from '@/lib/errors';
import { useAccess, useColours } from '@/theme';
import { Button } from './button';
import { Notice } from './notice';
import { Text } from './text';

/** A grey shape where something is about to appear. */
export function Bone({ height = 18, width = '100%', round = 8 }: { height?: number; width?: number | `${number}%`; round?: number }) {
  const { sunken } = useColours();
  return <View style={{ height, width, borderRadius: round, backgroundColor: sunken }} />;
}
/** Stands in for a screen while its data arrives. The shapes match a heading, a wide block and rows. */
export function Skeleton({ rows = 4, block = 0 }: { rows?: number; block?: number }) {
  const reduceMotion = useAccess((state) => state.reduceMotion);
  const glow = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) glow.set(withRepeat(withTiming(0.5, { duration: 700 }), -1, true));
    return () => cancelAnimation(glow);
  }, [glow, reduceMotion]);
  const style = useAnimatedStyle(() => ({ opacity: glow.get() }));
  return (
    <Animated.View style={[styles.skeleton, style]} accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
      {block ? <Bone height={block} round={14} /> : null}
      {Array.from({ length: rows }, (_, index) => <View key={index} style={styles.row}><Bone height={44} width={44} round={22} /><View style={styles.lines}><Bone width={index % 2 ? '55%' : '70%'} /><Bone width="38%" height={13} /></View></View>)}
    </Animated.View>
  );
}

interface EmptyProps {
  art?: ArtName;
  title: string;
  children?: string;
  action?: ReactNode;
}
/** Says what belongs here and how to start. */
export function Empty({ art, title, children, action }: EmptyProps) {
  return (
    <View style={styles.empty}>
      {art ? <Art name={art} /> : null}
      <Text look="heading" style={styles.centre}>{title}</Text>
      {children ? <Text shade="soft" style={styles.centre}>{children}</Text> : null}
      {action}
    </View>
  );
}

/**
 * Shows a query in all its states. Data that is already here stays on the screen when a refresh
 * fails, with a note above it, because old numbers are more use in a gym than an error page.
 */
export function Loaded<T>({ query, skeleton, children }: { query: UseQueryResult<T>; skeleton?: ReactNode; children: (data: T) => ReactNode }) {
  const { data, error, isPending, fetchStatus, refetch, isFetching } = query;
  const offline = isOffline(error) || fetchStatus === 'paused';
  if (data !== undefined)
    return (
      <>
        {offline ? <Notice tone="offline" quiet>You are offline. This is the last copy on this phone.</Notice> : error ? <><Notice tone="error">{explain(error)}</Notice><Button look="secondary" icon="refresh-cw" busy={isFetching} onPress={() => void refetch()}>Try again</Button></> : null}
        {children(data)}
      </>
    );
  if (isPending && !offline) return skeleton ?? <Skeleton />;
  return (
    <Empty art={offline ? 'rack' : undefined} title={offline ? 'You are offline' : 'This did not load'} action={<Button look="secondary" icon="refresh-cw" busy={isFetching && !offline} onPress={() => void refetch()}>Try again</Button>}>
      {offline ? 'This part of KTB needs a connection. A workout that is already open still works.' : explain(error)}
    </Empty>
  );
}

const styles = StyleSheet.create({
  skeleton: { gap: 18 },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  lines: { flex: 1, gap: 8 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 12 },
  centre: { textAlign: 'center' },
});
