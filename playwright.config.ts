import { defineConfig } from '@playwright/test';

// Browser journeys run against the Vite dev server with the mock pet API
// (VITE_PET_API=mock), so no OpenAI calls are made.
export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: 'chrome',
  },
  webServer: {
    command: 'VITE_PET_API=mock npx vite',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
  },
});
