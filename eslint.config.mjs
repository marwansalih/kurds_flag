// Lint rules (issue #15): ESLint's recommended set, with the right globals for each kind of file.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['lib/**', 'gifenc.esm.js', 'dist/**', 'test-results/**', 'playwright-report/**', 'node_modules/**'] },
  js.configs.recommended,
  {
    rules: {
      // The app deliberately ignores some errors, e.g. try { navigator.vibrate(8) } catch (e) {}.
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  { files: ['app.js', 'src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  { files: ['gif-worker.js'], languageOptions: { globals: globals.worker } },
  {
    files: ['tests/**/*.js', 'playwright.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-empty-pattern': 'off' },
  }, // Playwright fixtures: ({}, testInfo) => ...
  { files: ['tests/**/*.mjs', 'vite.config.mjs', 'eslint.config.mjs'], languageOptions: { globals: globals.node } },
];
