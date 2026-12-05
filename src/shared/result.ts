// Result<T> and OperationError, shared by browser and server.
// See aidlc-docs/inception/application-design/component-methods.md.

export type OperationName =
  | 'transcribe'
  | 'interpret'
  | 'generateSprite'
  | 'editCard'
  | 'confirmPet'
  | 'recordVoice'
  // Commentary operations, reserved for the commentary area.
  | 'prepareLines'
  | 'highlight'
  | 'recap';

export type ErrorCategory =
  | 'input' // the player can fix it (field issue, too long, empty)
  | 'provider' // OpenAI failed or returned something unusable
  | 'network' // the local server could not be reached
  | 'superseded' // a newer request replaced this one; never shown
  | 'unavailable'; // device capability missing (microphone)

export interface OperationError {
  operation: OperationName;
  category: ErrorCategory;
  /** Safe, player-facing text. Never contains raw input or model output. */
  message: string;
  /** Field that needs correction, for input errors. */
  field?: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: OperationError };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });

export const fail = <T = never>(
  operation: OperationName,
  category: ErrorCategory,
  message: string,
  field?: string,
): Result<T> => ({
  ok: false,
  error: field === undefined ? { operation, category, message } : { operation, category, message, field },
});
