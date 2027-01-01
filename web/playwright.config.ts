import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 4300;

/** PLAYWRIGHT_CHANNEL=msedge uses an installed browser instead of the one that Playwright downloads. */
const channel = process.env['PLAYWRIGHT_CHANNEL'];

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel,
    locale: 'en-GB',
    // On localhost the service worker holds back requests until all sounds are cached. Real hosts do that when idle.
    serviceWorkers: 'block',
    launchOptions: { args: ['--autoplay-policy=user-gesture-required', '--mute-audio'] },
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], channel } },
    {
      name: 'small-phone',
      testMatch: /layout/,
      use: { ...devices['Pixel 7'], channel, viewport: { width: 320, height: 568 } },
    },
  ],
  webServer: {
    command: 'node server/src/server.mjs',
    cwd: '..',
    env: {
      PORT: `${PORT}`,
      PUBLIC_URL: 'https://songs.example.org/',
      UPDATE_CHECK: 'off',
      DATA_DIR: join(tmpdir(), 'liederfunke-phone-tests'),
    },
    port: PORT,
    reuseExistingServer: !process.env['CI'],
  },
});
