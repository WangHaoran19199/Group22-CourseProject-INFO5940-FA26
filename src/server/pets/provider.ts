// Provider boundary for pet operations. The router validates requests and
// normalizes results; providers only talk to OpenAI (or return fixtures).

import { MOCK_TRANSCRIPT, mockInterpret, mockSprite } from '../../shared/pet-mock';
import { ok, type Result } from '../../shared/result';
import type { Appearance, AudioClip, CreationInput, Sprite, Transcript } from '../../shared/pet';

export interface PetProvider {
  readonly name: string;
  transcribe(clip: AudioClip): Promise<Result<Transcript>>;
  /** Returns untrusted card data; the router normalizes it. */
  interpret(input: CreationInput): Promise<Result<unknown>>;
  generateSprite(appearance: Appearance): Promise<Result<Sprite>>;
}

export class MockPetProvider implements PetProvider {
  readonly name = 'mock';
  async transcribe(): Promise<Result<Transcript>> {
    return ok({ ...MOCK_TRANSCRIPT });
  }
  async interpret(input: CreationInput): Promise<Result<unknown>> {
    return ok(mockInterpret(input));
  }
  async generateSprite(appearance: Appearance): Promise<Result<Sprite>> {
    return ok(mockSprite(appearance));
  }
}
