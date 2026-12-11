// Pet component: owns the source inputs, the draft revision under review,
// clarification answers and local edits, and picks the racing artwork.
// Session calls these methods; see component-methods.md ("Pet").

import type { PetApi } from '../../shared/api-pets';
import {
  appearanceKey,
  applyCardEdit,
  drawingKey,
  normalizeDraftCard,
  toConfirmedCard,
  validateAudioClip,
  validateCreationInput,
} from '../../shared/pet-validation';
import { fail, ok, type OperationName, type Result } from '../../shared/result';
import type {
  AudioClip,
  CardEdit,
  ConfirmedPet,
  CreationInput,
  PetDraft,
  PreparedExample,
  Sprite,
  Transcript,
} from '../../shared/pet';

const clone = <T>(v: T): T => structuredClone(v);

export class PetService {
  private revision = 0;
  private draft: PetDraft | null = null;
  private pending: AbortController | null = null;

  constructor(
    private readonly api: PetApi,
    private readonly sessionId: string,
  ) {}

  /** The draft currently under review, if any. */
  get current(): PetDraft | null {
    return this.draft;
  }

  private nextRevision(): number {
    this.pending?.abort();
    this.pending = new AbortController();
    this.revision += 1;
    return this.revision;
  }

  private isCurrent(sessionId: string, revision: number): boolean {
    return sessionId === this.sessionId && revision === this.revision;
  }

  private superseded<T>(operation: OperationName): Result<T> {
    return fail<T>(operation, 'superseded', 'A newer pet replaced this one.');
  }

  /** Opens a fresh editable copy of a bundled example. */
  loadExample(example: PreparedExample): PetDraft {
    const revision = this.nextRevision();
    this.draft = {
      sessionId: this.sessionId,
      revision,
      source: clone(example.source),
      card: clone(example.card),
      exampleId: example.id,
      sprite: clone(example.sprite),
    };
    return this.draft;
  }

  /** Transcribes a clip; the result is shown for editing before interpretation. */
  async transcribe(clip: AudioClip): Promise<Result<Transcript>> {
    const valid = validateAudioClip(clip);
    if (!valid.ok) return valid;
    const revision = this.revision;
    const result = await this.api.transcribe(valid.value, this.pending?.signal);
    if (revision !== this.revision) return this.superseded('transcribe');
    return result;
  }

  /** Requests a proposal for fresh input and makes it the current draft. */
  async interpret(source: CreationInput): Promise<Result<PetDraft>> {
    const valid = validateCreationInput(source);
    if (!valid.ok) return valid;
    const revision = this.nextRevision();
    const signal = this.pending!.signal;
    const result = await this.api.interpret(valid.value, signal);
    if (!this.isCurrent(this.sessionId, revision)) return this.superseded('interpret');
    const card = result.ok ? normalizeDraftCard(result.value) : result;
    if (!card.ok) {
      // Preserve the earlier draft for a player who restores those exact inputs.
      if (this.draft) this.draft = { ...this.draft, revision };
      return card;
    }
    this.draft = { sessionId: this.sessionId, revision, source: valid.value, card: card.value };
    return ok(this.draft);
  }

  /** Applies an appearance, habit, name or conflict-answer edit locally. */
  edit(draft: PetDraft, change: CardEdit): Result<PetDraft> {
    if (!this.isCurrent(draft.sessionId, draft.revision)) return this.superseded('editCard');
    const card = applyCardEdit(draft.card, change);
    if (!card.ok) return card;
    this.draft = { ...draft, card: card.value };
    return ok(this.draft);
  }

  /** Finds artwork that still matches the appearance after card edits. */
  matchingArtwork(draft: PetDraft, previous?: ConfirmedPet): Sprite | undefined {
    const key = appearanceKey(draft.card.appearance);
    return [draft.sprite, previous?.sprite].find((sprite) => sprite?.sourceKey === key);
  }

  /**
   * Validates the card and pairs it with artwork: the player's drawing when
   * supplied, otherwise matching existing artwork, otherwise a generated sprite.
   */
  async confirm(draft: PetDraft, previous?: ConfirmedPet, signal?: AbortSignal): Promise<Result<ConfirmedPet>> {
    const isActive = () => !signal?.aborted && this.isCurrent(draft.sessionId, draft.revision);
    if (!isActive()) return this.superseded('confirmPet');
    const card = toConfirmedCard(draft.card);
    if (!card.ok) return card;

    let sprite: Sprite;
    const drawing = draft.source.drawing;
    if (drawing) {
      sprite = { origin: 'drawing', imageDataUrl: drawing.pngDataUrl, sourceKey: drawingKey(drawing) };
    } else {
      const reusable = this.matchingArtwork(draft, previous);
      if (reusable) {
        sprite = reusable;
      } else {
        const draftSignal = this.pending?.signal;
        const requestSignal = signal && draftSignal ? AbortSignal.any([signal, draftSignal]) : signal ?? draftSignal;
        const generated = await this.api.generateSprite(card.value.appearance, requestSignal);
        if (!isActive()) return this.superseded('confirmPet');
        if (!generated.ok) return generated;
        sprite = generated.value;
        // Keep it on the draft so a later habit-only change can reuse it.
        this.draft = { ...draft, sprite };
      }
    }
    return ok({ sessionId: this.sessionId, revision: draft.revision, card: card.value, sprite });
  }

  /** Invalidates the draft and drops transient submissions. */
  reset(): void {
    this.nextRevision();
    this.pending = null;
    this.draft = null;
  }
}
