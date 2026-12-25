const preset = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Reanimated's own way to run its real animations outside a phone.
  resolver: 'react-native-reanimated/jest/resolver',
  // With an empty cache, the first screen test in a file compiles the whole app.
  testTimeout: 30_000,
  globalSetup: '<rootDir>/tests/setup/global-setup.js',
  setupFiles: ['<rootDir>/tests/setup/mocks.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup/setup.ts'],
  moduleNameMapper: { '^@/assets/(.*)$': '<rootDir>/assets/$1', '^@/(.*)$': '<rootDir>/src/$1' },
  // These packages ship as ES modules, so Jest must compile them.
  transformIgnorePatterns: preset.transformIgnorePatterns.map((pattern) => pattern.replace('(?!', '(?!@shopify/flash-list|')),
};
