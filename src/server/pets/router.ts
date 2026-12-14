// Pet routes: validate the request, call the provider, validate the result.

import { Router, type Response } from 'express';
import { PET_ROUTES } from '../../shared/api-pets';
import { normalizeDraftCard, validateAudioClip, validateCreationInput } from '../../shared/pet-validation';
import { fail, type Result } from '../../shared/result';
import type { Appearance } from '../../shared/pet';
import type { PetProvider } from './provider';

const statusFor = (r: Result<unknown>): number => {
  if (r.ok) return 200;
  return r.error.category === 'input' ? 400 : 502;
};

const send = (res: Response, r: Result<unknown>): void => {
  res.status(statusFor(r)).json(r);
};

const parseAppearance = (raw: unknown): Appearance | null => {
  // Reuse the card normalizer so appearance rules stay in one place.
  const card = normalizeDraftCard({ appearance: raw }, 'generateSprite');
  return card.ok ? card.value.appearance : null;
};

export const createPetRouter = (provider: PetProvider): Router => {
  const router = Router();

  router.post(PET_ROUTES.transcribe, async (req, res) => {
    const clip = validateAudioClip(req.body);
    if (!clip.ok) return send(res, clip);
    send(res, await provider.transcribe(clip.value));
  });

  router.post(PET_ROUTES.interpret, async (req, res) => {
    const input = validateCreationInput(req.body);
    if (!input.ok) return send(res, input);
    const raw = await provider.interpret(input.value);
    if (!raw.ok) return send(res, raw);
    send(res, normalizeDraftCard(raw.value));
  });

  router.post(PET_ROUTES.sprite, async (req, res) => {
    const appearance = parseAppearance(req.body);
    if (!appearance) return send(res, fail('generateSprite', 'input', 'Describe how your pet looks first.', 'appearance'));
    send(res, await provider.generateSprite(appearance));
  });

  return router;
};
