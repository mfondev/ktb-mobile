/* Native parts that a test cannot load. Everything else in the tests is the real app. */
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
/* The router's test tools put Reanimated's mock in place of Reanimated. That mock never moves anything,
   so the real one takes its place, and the animations run on the test clock. */
jest.mock('react-native-reanimated/mock', () => jest.requireActual('react-native-reanimated'));
jest.mock('expo-sqlite', () => require('./sqlite'));
jest.mock('expo-sqlite/kv-store', () => ({ __esModule: true, default: require('./sqlite').Storage }));
jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));
jest.mock('expo-secure-store', () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value), deleteItemAsync: async (key) => void kept.delete(key) };
});
jest.mock('@react-native-community/netinfo', () => require('@react-native-community/netinfo/jest/netinfo-mock'));
jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'));
jest.mock('expo-file-system', () => ({ File: class { constructor(...parts) { this.uri = parts.map((part) => part.uri ?? part).join('/'); this.exists = true; } copySync() {} delete() {} write() {} create() {} }, Paths: { document: { uri: 'file:///documents' }, cache: { uri: 'file:///cache' } } }));
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(async () => undefined), notificationAsync: jest.fn(async () => undefined), selectionAsync: jest.fn(async () => undefined), performAndroidHapticsAsync: jest.fn(async () => undefined), ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, AndroidHaptics: {} }));
jest.mock('expo-glass-effect', () => ({ GlassView: require('react-native').View, isLiquidGlassAvailable: () => false, isGlassEffectAPIAvailable: () => false }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: () => undefined }));
jest.mock('expo-screen-capture', () => ({ enableAppSwitcherProtectionAsync: jest.fn(async () => undefined), disableAppSwitcherProtectionAsync: jest.fn(async () => undefined), preventScreenCaptureAsync: jest.fn(async () => undefined), allowScreenCaptureAsync: jest.fn(async () => undefined) }));
jest.mock('expo-camera', () => ({ CameraView: require('react-native').View, useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn(async () => ({ granted: true }))] }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: null })) }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => undefined), isAvailableAsync: async () => true }));
/* The drawing itself is checked by eye on a phone. The tests check what someone can do with it. */
jest.mock('@/features/onboarding/stage', () => {
  const { View } = require('react-native');
  return { useSceneKit: () => ({}), Stage: () => require('react').createElement(View), StillScene: () => require('react').createElement(View) };
});
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: async () => true, setOptions: () => undefined, hideAsync: async () => undefined, hide: () => undefined }));
