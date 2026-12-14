// Browser clients for the pet routes. HttpPetApi calls the loopback Express
// server; MockPetApi returns fixed synthetic results with no network.

import { PET_ROUTES, type PetApi } from '../../shared/api-pets';
import { MOCK_TRANSCRIPT, mockInterpret, mockSprite } from '../../shared/pet-mock';
import { fail, ok, type OperationName, type Result } from '../../shared/result';
import type { Appearance, AudioClip, CreationInput, DraftCard, Sprite, Transcript } from '../../shared/pet';

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

const isResult = (v: unknown): v is Result<unknown> =>
  typeof v === 'object' && v !== null && typeof (v as { ok?: unknown }).ok === 'boolean';

export class HttpPetApi implements PetApi {
  constructor(private readonly fetchImpl: FetchLike = (i, init) => fetch(i, init)) {}

  private async post<T>(route: string, operation: OperationName, body: unknown, signal?: AbortSignal) {
    let response: Response;
    try {
      response = await this.fetchImpl(route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: signal ?? null,
      });
    } catch (e) {
      if (signal?.aborted) return fail<T>(operation, 'superseded', 'Request cancelled.');
      return fail<T>(operation, 'network', 'The game server could not be reached.');
    }
    try {
      const json: unknown = await response.json();
      if (isResult(json)) return json as Result<T>;
    } catch {
      // fall through
    }
    return fail<T>(operation, 'provider', 'The game server sent an unexpected reply.');
  }

  transcribe(input: AudioClip, signal?: AbortSignal): Promise<Result<Transcript>> {
    return this.post<Transcript>(PET_ROUTES.transcribe, 'transcribe', input, signal);
  }

  interpret(input: CreationInput, signal?: AbortSignal): Promise<Result<DraftCard>> {
    return this.post<DraftCard>(PET_ROUTES.interpret, 'interpret', input, signal);
  }

  generateSprite(input: Appearance, signal?: AbortSignal): Promise<Result<Sprite>> {
    return this.post<Sprite>(PET_ROUTES.sprite, 'generateSprite', input, signal);
  }
}

/** Development and test double. `delayMs` simulates provider latency. */
export class MockPetApi implements PetApi {
  calls = { transcribe: 0, interpret: 0, generateSprite: 0 };

  constructor(private readonly delayMs = 300) {}

  private wait(signal?: AbortSignal): Promise<boolean> {
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(true), this.delayMs);
      signal?.addEventListener('abort', () => {
        clearTimeout(t);
        resolve(false);
      });
    });
  }

  async transcribe(_input: AudioClip, signal?: AbortSignal): Promise<Result<Transcript>> {
    this.calls.transcribe++;
    if (!(await this.wait(signal))) return fail('transcribe', 'superseded', 'Request cancelled.');
    return ok({ ...MOCK_TRANSCRIPT });
  }

  async interpret(input: CreationInput, signal?: AbortSignal): Promise<Result<DraftCard>> {
    this.calls.interpret++;
    if (!(await this.wait(signal))) return fail('interpret', 'superseded', 'Request cancelled.');
    return ok(mockInterpret(input));
  }

  async generateSprite(input: Appearance, signal?: AbortSignal): Promise<Result<Sprite>> {
    this.calls.generateSprite++;
    if (!(await this.wait(signal))) return fail('generateSprite', 'superseded', 'Request cancelled.');
    return ok(mockSprite(input));
  }
}
