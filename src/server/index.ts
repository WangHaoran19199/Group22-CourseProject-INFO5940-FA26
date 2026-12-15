import { liveProvider, mockProvider } from './commentary/provider';
// Loopback Express server. Development: `npm run dev:server` (Vite proxies
// /api here). Demo: `npm run build && npm start` serves dist/ and the API.

import { resolve } from 'node:path';
import { createApp } from './app';
import { OpenAIPetProvider } from './pets/openai-provider';
import { MockPetProvider, type PetProvider } from './pets/provider';

try {
  process.loadEnvFile('.env');
} catch {
  // No .env file: rely on the shell environment.
}

if (process.argv.includes('--production')) process.env.NODE_ENV = 'production';

const port = Number(process.env.API_PORT ?? 8787);
const key = process.env.OPENAI_API_KEY?.trim();
const wantMock = process.env.PET_PROVIDER === 'mock' || !key;

const petProvider: PetProvider = wantMock ? new MockPetProvider() : new OpenAIPetProvider(key!);

const app = createApp({
  petProvider,
  commentaryProvider: wantMock ? mockProvider : liveProvider(key!,process.env.COMMENTARY_MODEL?.trim() || undefined),
  staticDir: process.env.NODE_ENV === 'production' ? resolve('dist') : undefined,
});

app.listen(port, '127.0.0.1', () => {
  console.info(`Draw & Dash API on http://127.0.0.1:${port} (pet provider: ${petProvider.name})`);
  if (!key && process.env.PET_PROVIDER !== 'mock') console.info('OPENAI_API_KEY not set; using mock responses.');
});
