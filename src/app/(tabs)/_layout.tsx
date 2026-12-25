import { NativeTabs } from 'expo-router/native-tabs';
import { useSegments } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from '@/components/ui/glass';
import { useChats } from '@/features/data';
import { RunningWorkout, useRunningWorkout } from '@/features/workouts/running-workout';
import { useUserNews } from '@/features/account/user-news';
import { hideSplash } from '@/lib/splash';
import { fonts, hasGlass, useColours } from '@/theme';

export const unstable_settings = { anchor: '(today)' };
/** The height of the system tab bar, for the bar that floats above it on phones without a native accessory. */
const tabBar = Platform.OS === 'ios' ? 49 : 80;

export default function Tabs() {
  const colours = useColours();
  const chats = useChats();
  const running = useRunningWorkout();
  const insets = useSafeAreaInsets();
  const deep = (useSegments() as string[]).length > 3;
  useUserNews();
  const unread = chats.data?.reduce((sum, chat) => sum + chat.unread, 0) ?? 0;
  return (
    <View style={[styles.fill, { backgroundColor: colours.chalk }]} onLayout={hideSplash}>
      <NativeTabs
        tintColor={colours.action}
        iconColor={{ default: colours.soft, selected: colours.action }}
        labelStyle={{ default: { fontFamily: fonts.semibold, color: colours.soft }, selected: { fontFamily: fonts.bold, color: colours.action } }}
        badgeBackgroundColor={colours.action}
        badgeTextColor={colours.onAction}
        {...(Platform.OS === 'android' ? { backgroundColor: colours.surface, indicatorColor: colours.sunken, labelVisibilityMode: 'labeled' as const } : {})}>
        <NativeTabs.Trigger name="(today)">
          <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="today" />
          <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(train)">
          <NativeTabs.Trigger.Icon sf={{ default: 'dumbbell', selected: 'dumbbell.fill' }} md="fitness_center" />
          <NativeTabs.Trigger.Label>Train</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(food)">
          <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
          <NativeTabs.Trigger.Label>Food</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(chat)">
          <NativeTabs.Trigger.Icon sf={{ default: 'bubble.left', selected: 'bubble.left.fill' }} md="chat" />
          <NativeTabs.Trigger.Label>Chat</NativeTabs.Trigger.Label>
          {unread > 0 ? <NativeTabs.Trigger.Badge>{String(unread)}</NativeTabs.Trigger.Badge> : null}
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(progress)">
          <NativeTabs.Trigger.Icon sf="chart.line.uptrend.xyaxis" md="show_chart" />
          <NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        {hasGlass && running ? (
          <NativeTabs.BottomAccessory>
            <RunningWorkout session={running} accessory />
          </NativeTabs.BottomAccessory>
        ) : null}
      </NativeTabs>
      {!hasGlass && running && !deep ? (
        <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(160)} style={[styles.floating, { bottom: tabBar + insets.bottom + 8 }]}>
          <Glass style={styles.bar}><RunningWorkout session={running} /></Glass>
        </Animated.View>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1 },
  floating: { position: 'absolute', left: 12, right: 12 },
  bar: { borderRadius: 20 },
});
