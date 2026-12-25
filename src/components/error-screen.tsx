import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, View } from 'react-native';
import { useColours } from '@/theme';
import { Button } from './ui/button';
import { Empty } from './ui/state';

/** What someone sees when a screen breaks. Their sets are already on the disk by then. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { chalk } = useColours();
  return (
    <View style={[styles.fill, { backgroundColor: chalk }]} onLayout={() => SplashScreen.hide()}>
      <Empty art="rack" title="Something broke on this screen" action={<Button onPress={() => void retry()}>Try again</Button>}>Everything that you logged is still on this phone.</Empty>
    </View>
  );
}
const styles = StyleSheet.create({ fill: { flex: 1, justifyContent: 'center', padding: 20 } });
