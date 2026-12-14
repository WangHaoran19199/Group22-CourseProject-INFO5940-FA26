// Pure validation and transformation rules for pet creation. Used by the
// browser before sending and by the server on requests and model output.

import {
  HABITS,
  LIMITS,
  MOTION_CONFLICT_ID,
  MOTION_OPTIONS,
  MOTION_QUESTION,
  MOTION_STYLES,
  isHabitId,
  type MotionStyle,
  type Appearance,
  type AudioClip,
  type CardEdit,
  type ConfirmedCard,
  type Conflict,
  type CreationInput,
  type DraftCard,
  type Drawing,
  type HabitId,
} from './pet';
import { fail, ok, type OperationName, type Result } from './result';

const PNG_PREFIX = 'data:image/png;base64,';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const cleanText = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Approximate decoded size of a base64 payload. */
export const base64Bytes = (b64: string): number => {
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
};

/** FNV-1a 32-bit hash, hex. Deterministic and dependency-free. */
export const hashString = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
};

/** Canonical form of an appearance, so equal appearances share a key. */
export const canonicalAppearance = (a: Appearance): string =>
  JSON.stringify({
    species: a.species.trim().toLowerCase(),
    description: a.description.trim().toLowerCase(),
    features: a.features.map((f) => f.trim().toLowerCase()).filter(Boolean).sort(),
  });

export const appearanceKey = (a: Appearance): string => `appearance:${hashString(canonicalAppearance(a))}`;
export const drawingKey = (d: Drawing): string => `drawing:${hashString(d.pngDataUrl)}`;

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

export const validateDrawing = (raw: unknown, operation: OperationName = 'interpret'): Result<Drawing> => {
  if (!isRecord(raw) || typeof raw.pngDataUrl !== 'string' || !raw.pngDataUrl.startsWith(PNG_PREFIX)) {
    return fail(operation, 'input', 'The drawing could not be read. Try drawing again.', 'drawing');
  }
  if (base64Bytes(raw.pngDataUrl.slice(PNG_PREFIX.length)) > LIMITS.maxDrawingBytes) {
    return fail(operation, 'input', 'The drawing is too large to send.', 'drawing');
  }
  const width = Number(raw.width);
  const height = Number(raw.height);
  const strokeCount = Number(raw.strokeCount);
  if (!(width > 0 && height > 0 && strokeCount > 0)) {
    return fail(operation, 'input', 'The canvas is empty.', 'drawing');
  }
  return ok({ pngDataUrl: raw.pngDataUrl, width, height, strokeCount });
};

/** Validates selected creation inputs; at least one must be non-empty. */
export const validateCreationInput = (raw: unknown): Result<CreationInput> => {
  if (!isRecord(raw)) return fail('interpret', 'input', 'Nothing was submitted.');
  const result: CreationInput = {};

  if (raw.text !== undefined) {
    if (typeof raw.text !== 'string') return fail('interpret', 'input', 'The description must be text.', 'text');
    if (raw.text.length > LIMITS.maxTextChars) {
      return fail('interpret', 'input', `Keep the description under ${LIMITS.maxTextChars} characters.`, 'text');
    }
    const text = raw.text.trim();
    if (text) result.text = text;
  }
  if (raw.transcript !== undefined) {
    if (typeof raw.transcript !== 'string') {
      return fail('interpret', 'input', 'The transcript must be text.', 'transcript');
    }
    if (raw.transcript.length > LIMITS.maxTranscriptChars) {
      return fail('interpret', 'input', `Keep the transcript under ${LIMITS.maxTranscriptChars} characters.`, 'transcript');
    }
    const transcript = raw.transcript.trim();
    if (transcript) result.transcript = transcript;
  }
  if (raw.drawing !== undefined) {
    const drawing = validateDrawing(raw.drawing);
    if (!drawing.ok) return drawing;
    result.drawing = drawing.value;
  }
  if (!result.drawing && !result.text && !result.transcript) {
    return fail('interpret', 'input', 'Draw, describe, or record your pet first.');
  }
  return ok(result);
};

export const validateAudioClip = (raw: unknown): Result<AudioClip> => {
  if (!isRecord(raw) || typeof raw.base64 !== 'string' || typeof raw.mimeType !== 'string') {
    return fail('transcribe', 'input', 'The recording could not be read.', 'voice');
  }
  if (!/^audio\/[\w.+-]+(;.*)?$/.test(raw.mimeType)) {
    return fail('transcribe', 'input', 'Unsupported recording format.', 'voice');
  }
  const durationMs = Number(raw.durationMs);
  if (!(durationMs > 0)) return fail('transcribe', 'input', 'The recording is empty.', 'voice');
  if (durationMs > LIMITS.maxAudioMs + 500) {
    return fail('transcribe', 'input', `Keep recordings under ${LIMITS.maxAudioMs / 1000} seconds.`, 'voice');
  }
  if (base64Bytes(raw.base64) > LIMITS.maxAudioBytes) {
    return fail('transcribe', 'input', 'The recording is too large.', 'voice');
  }
  return ok({ mimeType: raw.mimeType, base64: raw.base64, durationMs });
};

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

/** Keeps only supported habit IDs, without duplicates, at most two. */
export const sanitizeHabits = (raw: unknown): HabitId[] => {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<HabitId>();
  for (const h of raw) {
    if (isHabitId(h)) seen.add(h);
    if (seen.size === LIMITS.maxHabits) break;
  }
  return [...seen];
};

const normalizeAppearance = (raw: unknown): Appearance | null => {
  if (!isRecord(raw)) return null;
  const species = cleanText(raw.species, 60);
  const description = cleanText(raw.description, LIMITS.maxAppearanceChars);
  if (!description) return null;
  const features = Array.isArray(raw.features)
    ? raw.features.map((f) => cleanText(f, LIMITS.maxFeatureChars)).filter(Boolean).slice(0, LIMITS.maxFeatures)
    : [];
  return { species: species || 'creature', description, features };
};

/** The movement question always uses the fixed wording and options. */
const movementConflict = (): Conflict => ({
  id: MOTION_CONFLICT_ID,
  question: MOTION_QUESTION,
  options: MOTION_OPTIONS.map((o) => ({ ...o })),
});

const normalizeConflicts = (raw: unknown): Conflict[] => {
  if (!Array.isArray(raw)) return [];
  const out: Conflict[] = [];
  raw.forEach((c, i) => {
    if (!isRecord(c)) return;
    if (c.id === MOTION_CONFLICT_ID) {
      if (!out.some((x) => x.id === MOTION_CONFLICT_ID)) out.push(movementConflict());
      return;
    }
    const question = cleanText(c.question, 160);
    const options = Array.isArray(c.options)
      ? c.options
          .map((o, j) =>
            isRecord(o) ? { id: cleanText(o.id, 40) || `option-${j + 1}`, label: cleanText(o.label, 80) } : null,
          )
          .filter((o): o is { id: string; label: string } => o !== null && o.label !== '')
      : [];
    const uniqueIds = new Set(options.map((o) => o.id));
    if (!question || options.length < 2 || uniqueIds.size !== options.length) return;
    out.push({ id: cleanText(c.id, 40) || `conflict-${i + 1}`, question, options: options.slice(0, 4) });
  });
  return out.slice(0, 3);
};

/**
 * Turns untrusted data (a model response or a request body) into a DraftCard.
 * Unsupported habits and malformed questions are dropped, so they can never
 * reach the confirmed race rules (US-03).
 */
export const normalizeDraftCard = (raw: unknown, operation: OperationName = 'interpret'): Result<DraftCard> => {
  if (!isRecord(raw)) return fail(operation, 'provider', 'The pet could not be interpreted. Try again.');
  const appearance = normalizeAppearance(raw.appearance);
  if (!appearance) return fail(operation, 'provider', 'The pet could not be interpreted. Try again.');
  const name = cleanText(raw.name, LIMITS.maxNameChars) || 'My pet';
  return ok({ name, appearance, habits: sanitizeHabits(raw.habits), conflicts: normalizeConflicts(raw.conflicts) });
};

/** Applies a local player edit before confirmation (decision 1A). */
export const applyCardEdit = (card: DraftCard, edit: CardEdit): Result<DraftCard> => {
  switch (edit.kind) {
    case 'name': {
      const name = cleanText(edit.name, LIMITS.maxNameChars);
      if (!name) return fail('editCard', 'input', 'Give your pet a name.', 'name');
      return ok({ ...card, name });
    }
    case 'appearance': {
      const merged = normalizeAppearance({ ...card.appearance, ...edit.appearance });
      if (!merged) return fail('editCard', 'input', 'Describe how your pet looks.', 'appearance');
      return ok({ ...card, appearance: merged });
    }
    case 'habits': {
      if (edit.habits.length > LIMITS.maxHabits) {
        return fail('editCard', 'input', `Choose up to ${LIMITS.maxHabits} habits.`, 'habits');
      }
      if (!edit.habits.every(isHabitId)) return fail('editCard', 'input', 'That habit is not available.', 'habits');
      return ok({ ...card, habits: [...new Set(edit.habits)] });
    }
    case 'answer': {
      const conflict = card.conflicts.find((c) => c.id === edit.conflictId);
      if (!conflict || !conflict.options.some((o) => o.id === edit.optionId)) {
        return fail('editCard', 'input', 'Choose one of the listed answers.', `conflict:${edit.conflictId}`);
      }
      return ok({
        ...card,
        conflicts: card.conflicts.map((c) => (c.id === edit.conflictId ? { ...c, answer: edit.optionId } : c)),
      });
    }
  }
};

export const unresolvedConflicts = (card: DraftCard): Conflict[] =>
  card.conflicts.filter((c) => !c.answer || !c.options.some((o) => o.id === c.answer));

/** Checks a draft is ready to race and returns the confirmed card. */
export const toConfirmedCard = (card: DraftCard): Result<ConfirmedCard> => {
  const open = unresolvedConflicts(card);
  if (open.length > 0) {
    return fail('confirmPet', 'input', 'Answer the question on the card first.', `conflict:${open[0]!.id}`);
  }
  if (card.habits.length > LIMITS.maxHabits || !card.habits.every((h) => h in HABITS)) {
    return fail('confirmPet', 'input', `Choose up to ${LIMITS.maxHabits} listed habits.`, 'habits');
  }
  if (!card.name.trim()) return fail('confirmPet', 'input', 'Give your pet a name.', 'name');
  if (!card.appearance.description.trim()) {
    return fail('confirmPet', 'input', 'Describe how your pet looks.', 'appearance');
  }
  const movement = card.conflicts.find((c) => c.id === MOTION_CONFLICT_ID)?.answer;
  return ok({
    name: card.name,
    appearance: { ...card.appearance, features: [...card.appearance.features] },
    habits: [...card.habits],
    resolutions: card.conflicts.map((c) => ({
      conflictId: c.id,
      question: c.question,
      answer: c.options.find((o) => o.id === c.answer)!.label,
    })),
    motion: isMotionStyle(movement) ? movement : 'walk',
  });
};

export const isMotionStyle = (v: unknown): v is MotionStyle =>
  typeof v === 'string' && (MOTION_STYLES as readonly string[]).includes(v);
