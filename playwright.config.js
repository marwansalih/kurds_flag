// @ts-check
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    trace: 'off',
    acceptDownloads: true,
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // DIST=1 runs the same tests against the Vite build in dist/ (run `npm run build` first).
  webServer: {
    command: 'node tests/serve.mjs',
    env: process.env.DIST ? { ROOT: 'dist' } : {},
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI && !process.env.DIST,
  },
});
