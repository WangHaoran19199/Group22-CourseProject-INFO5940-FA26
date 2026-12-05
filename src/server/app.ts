// Express app factory. Each area mounts its router here; the commentary area
// can add createCommentaryRouter(...) next to the pet router.

import express, { type ErrorRequestHandler } from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fail } from '../shared/result';
import { createPetRouter } from './pets/router';
import type { PetProvider } from './pets/provider';

export interface AppOptions {
  petProvider: PetProvider;
  /** Built frontend to serve (demo mode). */
  staticDir?: string;
}

export const createApp = ({ petProvider, staticDir }: AppOptions) => {
  const app = express();
  app.disable('x-powered-by');
  // Drawings and clips are capped at 2 MiB each; base64 adds about a third.
  app.use('/api', express.json({ limit: '6mb' }));
  app.use(createPetRouter(petProvider));

  app.use('/api', (_req, res) => {
    res.status(404).json(fail('interpret', 'input', 'Unknown API route.'));
  });

  if (staticDir && existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get('/{*path}', (_req, res) => res.sendFile(resolve(staticDir, 'index.html')));
  }

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const tooLarge = (err as { type?: string }).type === 'entity.too.large';
    console.error(`[error] ${tooLarge ? 'payload_too_large' : 'unhandled'}`);
    res
      .status(tooLarge ? 413 : 500)
      .json(fail('interpret', tooLarge ? 'input' : 'provider', tooLarge ? 'That upload is too large.' : 'Something went wrong on the game server.'));
  };
  app.use(onError);
  return app;
};
