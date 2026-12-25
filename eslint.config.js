// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*', 'relics/*'] },
  // Hermes, the engine on the phone, has no `toSorted`. Node has it, so the tests alone would not notice.
  { files: ['src/**/*.{ts,tsx}'], rules: { 'no-restricted-properties': ['error', { property: 'toSorted', message: 'Hermes does not have it. Use [...list].sort().' }] } },
  { files: ['tests/**/*.{js,ts,tsx}'], languageOptions: { globals: { jest: 'readonly' } } },
  { files: ['scripts/*.mjs'], languageOptions: { globals: { Buffer: 'readonly' } } },
]);
