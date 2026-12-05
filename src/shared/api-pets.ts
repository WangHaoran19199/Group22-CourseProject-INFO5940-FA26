// Local API contract for the pet-creation routes. Each route is POST and
// returns a JSON Result<T>. The commentary area adds its own routes alongside.

import type { Appearance, AudioClip, CreationInput, DraftCard, Sprite, Transcript } from './pet';
import type { Result } from './result';

export const PET_ROUTES = {
  transcribe: '/api/voice/transcribe',
  interpret: '/api/pets/interpret',
  sprite: '/api/pets/sprite',
} as const;

/** Client-side view of the pet routes; HTTP and mock implementations exist. */
export interface PetApi {
  transcribe(input: AudioClip, signal?: AbortSignal): Promise<Result<Transcript>>;
  interpret(input: CreationInput, signal?: AbortSignal): Promise<Result<DraftCard>>;
  generateSprite(input: Appearance, signal?: AbortSignal): Promise<Result<Sprite>>;
}
