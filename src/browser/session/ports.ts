import type { AudioClip, CardEdit, ConfirmedPet, CreationInput, PetDraft, Sprite, Transcript } from '../../shared/pet';
import type { OperationError, Result } from '../../shared/result';
import type { FinishRecord, RaceBrief, RaceUpdate } from '../engine/types';
import type { Roster } from './race-setup';
import type { PetService } from '../pet/pet-service';

export type Caption = {
  raceId: string;
  kind: 'opening'|'routine'|'highlight'|'recap';
  text: string;
  priority: number;
  refs: number[];
  timeMs: number;
};
export type PreparedLines = { opening: Caption; routine: Record<string, string> };
export type CommentaryView = {
  raceId: string | null;
  captions: Caption[];
  sound: boolean;
  mode?: 'live'|'mock';
  voice: 'ready'|'unavailable'|'simulated'|'playing';
  error: OperationError | null;
};
export interface Commentary {
  prepare(brief: RaceBrief): Promise<Result<PreparedLines>>;
  // Session releases the prepared opening once artwork and text are ready.
  showOpening(raceId: string): void;
  observe(update: RaceUpdate): void;
  finish(record: FinishRecord): Promise<Result<Caption>>;
  setSound(enabled: boolean): void;
  clearRace(): void;
  read(): CommentaryView;
  subscribe(listener: () => void): () => void;
  // Suppress missed calls during background catch-up.
  hidden(value: boolean): void;
}
export type EditorAction =
  | { kind: 'example'; id: string }
  | { kind: 'interpret'; input: CreationInput }
  | { kind: 'transcribe'; clip: AudioClip }
  | { kind: 'edit'; change: CardEdit }
  | { kind: 'confirm' } | { kind: 'cancel' } | { kind: 'changed' };
export type PlayerIntent =
  | { kind: 'editor'; activation: number; token: symbol; action: EditorAction }
  | { kind: 'start'; activation: number }
  | { kind: 'cheer'; raceId: string; atMs: number }
  | { kind: 'sound'; enabled: boolean }
  | { kind: 'visibility'; hidden: boolean }
  | { kind: 'back'|'replay'|'restart'|'exit' };
export interface ScreenState {
  phase: 'creation'|'ready'|'preparing'|'countdown'|'racing'|'results'|'closed';
  activation: number;
  draft: PetDraft | null;
  confirmed?: ConfirmedPet;
  artwork?: Sprite;
  reply?: { token: symbol; result: Result<Transcript | PetDraft | ConfirmedPet> };
  roster?: Roster;
  update?: RaceUpdate;
  record?: FinishRecord;
  goAt?: number;
  countdown?: number;
  waiting?: 'prepareLines'|'recap';
  longWait?: boolean;
  error?: OperationError;
  commentary: CommentaryView;
}
export interface SessionPort {
  dispatch(intent: PlayerIntent): void;
  advanceTo(raceTimeMs: number): void;
  read(): Readonly<ScreenState>;
  subscribe(listener: () => void): () => void;
}
export interface Dependencies {
  pet: PetService;
  commentary: Commentary;
  loadArt: (roster: Roster, signal: AbortSignal) => Promise<void>;
  now: () => number;
  newId: () => string;
  newSeed: () => number;
}
