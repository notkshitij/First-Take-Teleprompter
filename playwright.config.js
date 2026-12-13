import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4175';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    channel: 'chrome',
    headless: Boolean(process.env.CI),
    serviceWorkers: 'block',
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--disable-background-networking'] },
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npm run build && node tests/local-build-server.mjs',
    url: baseURL,
  },
});
