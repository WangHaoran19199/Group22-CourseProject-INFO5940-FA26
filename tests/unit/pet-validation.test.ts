import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { HABIT_IDS, LIMITS, MOTION_QUESTION, type DraftCard } from '../../src/shared/pet';
import {
  appearanceKey,
  applyCardEdit,
  normalizeDraftCard,
  sanitizeHabits,
  toConfirmedCard,
  validateAudioClip,
  validateCreationInput,
} from '../../src/shared/pet-validation';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

const baseCard = (): DraftCard => ({
  name: 'Biscuit',
  appearance: { species: 'dog', description: 'A tan puppy.', features: ['floppy ears'] },
  habits: ['snack-stop'],
  conflicts: [],
});

describe('validateCreationInput', () => {
  it('accepts each input on its own (US-01, US-02)', () => {
    expect(validateCreationInput({ text: 'a dog' }).ok).toBe(true);
    expect(validateCreationInput({ transcript: 'a cat' }).ok).toBe(true);
    expect(validateCreationInput({ drawing: { pngDataUrl: PNG, width: 10, height: 10, strokeCount: 1 } }).ok).toBe(true);
  });

  it('rejects an empty submission', () => {
    const r = validateCreationInput({ text: '   ' });
    expect(r.ok).toBe(false);
  });

  it('rejects text over the limit and non-PNG drawings', () => {
    expect(validateCreationInput({ text: 'x'.repeat(LIMITS.maxTextChars + 1) }).ok).toBe(false);
    const r = validateCreationInput({ drawing: { pngDataUrl: 'data:image/jpeg;base64,AA', width: 1, height: 1, strokeCount: 1 } });
    expect(r.ok).toBe(false);
  });
});

describe('validateAudioClip', () => {
  it('enforces the 15 second limit', () => {
    expect(validateAudioClip({ mimeType: 'audio/webm', base64: 'AAAA', durationMs: 5000 }).ok).toBe(true);
    expect(validateAudioClip({ mimeType: 'audio/webm', base64: 'AAAA', durationMs: 20000 }).ok).toBe(false);
    expect(validateAudioClip({ mimeType: 'video/mp4', base64: 'AAAA', durationMs: 1000 }).ok).toBe(false);
  });
});

describe('normalizeDraftCard (model output)', () => {
  it('drops unsupported effects so they cannot reach the race (US-03)', () => {
    const r = normalizeDraftCard({
      name: 'Zap',
      appearance: { species: 'dragon', description: 'Green dragon', features: [] },
      habits: ['fly', 'snack-stop', 'teleport', 'snack-stop', 'chase-burst', 'nap-slowdown'],
      conflicts: [],
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.habits).toEqual(['snack-stop', 'chase-burst']);
  });

  it('keeps a well-formed conflict and drops a malformed one', () => {
    const r = normalizeDraftCard({
      name: 'Wingy',
      appearance: { species: 'dog', description: 'A dog with wings', features: ['wings'] },
      habits: [],
      conflicts: [
        { id: 'wings', question: 'What are the wings for?', options: [{ id: 'decorative', label: 'Decorative' }, { id: 'remove', label: 'Remove' }] },
        { id: 'bad', question: 'Only one option?', options: [{ id: 'a', label: 'A' }] },
      ],
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.conflicts.map((c) => c.id)).toEqual(['wings']);
  });

  it('replaces model wording for the movement question with the fixed options', () => {
    const r = normalizeDraftCard({
      name: 'Blob',
      appearance: { species: 'blob', description: 'A round blob', features: [] },
      habits: [],
      conflicts: [{ id: 'movement', question: 'Add legs?', options: [{ id: 'yes', label: 'Draw legs for me' }, { id: 'no', label: 'No' }] }],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.conflicts[0]?.options.map((o) => o.id)).toEqual(['walk', 'hop', 'roll', 'float']);
    expect(r.value.conflicts[0]?.question).toBe(MOTION_QUESTION);
  });

  it('fails when appearance is missing', () => {
    expect(normalizeDraftCard({ name: 'x', habits: [] }).ok).toBe(false);
  });

  it('always yields at most two unique supported habits (property)', () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(fc.constantFrom(...HABIT_IDS), fc.string())), (habits) => {
        const out = sanitizeHabits(habits);
        expect(out.length).toBeLessThanOrEqual(LIMITS.maxHabits);
        expect(new Set(out).size).toBe(out.length);
        for (const h of out) expect(HABIT_IDS).toContain(h);
      }),
    );
  });
});

describe('applyCardEdit and toConfirmedCard', () => {
  it('limits habits to two and allows zero (US-03)', () => {
    expect(applyCardEdit(baseCard(), { kind: 'habits', habits: ['snack-stop', 'chase-burst', 'post-scratch'] }).ok).toBe(false);
    const none = applyCardEdit(baseCard(), { kind: 'habits', habits: [] });
    expect(none.ok).toBe(true);
    if (none.ok) expect(toConfirmedCard(none.value).ok).toBe(true);
  });

  it('requires an answer to each conflict before confirmation', () => {
    const card: DraftCard = {
      ...baseCard(),
      conflicts: [{ id: 'wings', question: 'Wings?', options: [{ id: 'decorative', label: 'Decorative only' }, { id: 'remove', label: 'Remove' }] }],
    };
    expect(toConfirmedCard(card).ok).toBe(false);
    const answered = applyCardEdit(card, { kind: 'answer', conflictId: 'wings', optionId: 'decorative' });
    expect(answered.ok).toBe(true);
    if (!answered.ok) return;
    const confirmed = toConfirmedCard(answered.value);
    expect(confirmed.ok).toBe(true);
    if (confirmed.ok) expect(confirmed.value.resolutions[0]?.answer).toBe('Decorative only');
  });

  it('rejects an answer that is not one of the options', () => {
    const card: DraftCard = {
      ...baseCard(),
      conflicts: [{ id: 'wings', question: 'Wings?', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }],
    };
    expect(applyCardEdit(card, { kind: 'answer', conflictId: 'wings', optionId: 'z' }).ok).toBe(false);
  });
});

describe('appearanceKey', () => {
  it('ignores feature order and case (property)', () => {
    fc.assert(
      fc.property(fc.array(fc.string({ minLength: 1, maxLength: 10 }), { maxLength: 5 }), (features) => {
        const a = { species: 'Dog', description: 'Tan', features };
        const b = { species: 'dog', description: 'tan', features: [...features].reverse() };
        expect(appearanceKey(a)).toBe(appearanceKey(b));
      }),
    );
  });

  it('changes when the description changes', () => {
    const a = { species: 'dog', description: 'tan', features: [] };
    expect(appearanceKey(a)).not.toBe(appearanceKey({ ...a, description: 'blue' }));
  });
});
