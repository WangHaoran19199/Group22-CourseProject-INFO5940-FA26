import { defineConfig } from 'vite';

// The browser app lives in src/browser. During development Vite proxies /api
// to the loopback Express server (npm run dev:server). For the demo, Express
// serves the built files from dist/ and the API from one localhost origin.
const API_PORT = Number(process.env.API_PORT ?? 8787);

export default defineConfig(({ mode }) => ({
  root: 'src/browser',
  define: mode === 'pet-mock' ? { 'import.meta.env.VITE_PET_API': JSON.stringify('mock') } : undefined,
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': `http://127.0.0.1:${API_PORT}`,
    },
  },
}));
