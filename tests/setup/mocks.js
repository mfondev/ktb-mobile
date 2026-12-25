/* Native parts that a test cannot load. Everything else in the tests is the real app. */
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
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
