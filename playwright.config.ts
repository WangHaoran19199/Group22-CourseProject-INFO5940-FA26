import { defineConfig } from '@playwright/test';

// Browser journeys run against the Vite dev server with the mock pet API
// on a dedicated loopback port, so no OpenAI calls are made.
const baseURL = 'http://127.0.0.1:5174';

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL,
    channel: 'chrome',
  },
  webServer: {
    command: 'npm run dev:mock -- --port 5174 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
});
