import { describe, expect, it } from 'vitest';
import { MockPetApi } from '../../src/browser/client/pet-api';
import { PREPARED_EXAMPLES } from '../../src/browser/pet/examples';
import { PetService } from '../../src/browser/pet/pet-service';
import type { Drawing } from '../../src/shared/pet';

const setup = () => {
  const api = new MockPetApi(1);
  return { api, service: new PetService(api, 'session-1') };
};

const drawing: Drawing = { pngDataUrl: 'data:image/png;base64,iVBORw0KGgo=', width: 512, height: 512, strokeCount: 2 };

describe('PetService', () => {
  it('confirms a prepared example with its bundled artwork and no API calls', async () => {
    const { api, service } = setup();
    const draft = service.loadExample(PREPARED_EXAMPLES[0]!);
    const pet = await service.confirm(draft);
    expect(pet.ok).toBe(true);
    if (!pet.ok) return;
    expect(pet.value.sprite.origin).toBe('example');
    expect(pet.value.card.habits).toEqual(['snack-stop', 'chase-burst']);
    expect(api.calls.interpret + api.calls.generateSprite).toBe(0);
  });

  it('gives a fresh copy of an example each time', () => {
    const { service } = setup();
    const first = service.loadExample(PREPARED_EXAMPLES[0]!);
    const edited = service.edit(first, { kind: 'name', name: 'Changed' });
    expect(edited.ok).toBe(true);
    const second = service.loadExample(PREPARED_EXAMPLES[0]!);
    expect(second.card.name).toBe('Biscuit');
    expect(PREPARED_EXAMPLES[0]!.card.name).toBe('Biscuit');
  });

  it('uses the player drawing as the sprite, even with text (US-04)', async () => {
    const { api, service } = setup();
    const draft = await service.interpret({ drawing, text: 'a dog with four legs who loves snacks' });
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;
    const pet = await service.confirm(draft.value);
    expect(pet.ok).toBe(true);
    if (!pet.ok) return;
    expect(pet.value.sprite.origin).toBe('drawing');
    expect(pet.value.sprite.imageDataUrl).toBe(drawing.pngDataUrl);
    expect(api.calls.generateSprite).toBe(0);
  });

  it('generates artwork for text only, then reuses it after a habit-only edit (US-05)', async () => {
    const { api, service } = setup();
    const draft = await service.interpret({ text: 'A blue pet with three ears that likes naps' });
    expect(draft.ok).toBe(true);
    if (!draft.ok) return;
    const first = await service.confirm(draft.value);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.value.sprite.origin).toBe('generated');
    expect(api.calls.generateSprite).toBe(1);

    const edited = service.edit(service.current!, { kind: 'habits', habits: ['snack-stop'] });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    const second = await service.confirm(edited.value, first.value);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.value.card.habits).toEqual(['snack-stop']);
    expect(second.value.sprite).toEqual(first.value.sprite);
    expect(api.calls.generateSprite).toBe(1);
  });

  it('requests new artwork when the appearance changes', async () => {
    const { api, service } = setup();
    const draft = await service.interpret({ text: 'A blue cat' });
    if (!draft.ok) throw new Error('interpret failed');
    const first = await service.confirm(draft.value);
    if (!first.ok) throw new Error('confirm failed');
    const edited = service.edit(service.current!, { kind: 'appearance', appearance: { description: 'A red cat' } });
    if (!edited.ok) throw new Error('edit failed');
    await service.confirm(edited.value, first.value);
    expect(api.calls.generateSprite).toBe(2);
  });

  it('asks about wings that cannot fly and keeps them decorative (US-03)', async () => {
    const { service } = setup();
    const draft = await service.interpret({ drawing, text: 'A dog with wings and legs that cannot fly' });
    if (!draft.ok) throw new Error('interpret failed');
    expect(draft.value.card.conflicts.length).toBe(1);
    const blocked = await service.confirm(draft.value);
    expect(blocked.ok).toBe(false);
    const answered = service.edit(draft.value, { kind: 'answer', conflictId: 'wings', optionId: 'decorative' });
    if (!answered.ok) throw new Error('answer failed');
    const pet = await service.confirm(answered.value);
    expect(pet.ok).toBe(true);
    if (pet.ok) expect(pet.value.card.resolutions[0]?.answer).toBe('Decorative only');
  });

  it('asks how a legless drawing moves and passes the answer on without changing habits', async () => {
    const { service } = setup();
    const draft = await service.interpret({ drawing, text: 'a round blob who loves snacks' });
    if (!draft.ok) throw new Error('interpret failed');
    expect(draft.value.card.conflicts.map((c) => c.id)).toEqual(['movement']);
    expect((await service.confirm(draft.value)).ok).toBe(false);
    const answered = service.edit(draft.value, { kind: 'answer', conflictId: 'movement', optionId: 'hop' });
    if (!answered.ok) throw new Error('answer failed');
    const pet = await service.confirm(answered.value);
    expect(pet.ok).toBe(true);
    if (!pet.ok) return;
    expect(pet.value.card.motion).toBe('hop');
    expect(pet.value.card.habits).toEqual(['snack-stop']);
    expect(pet.value.sprite.origin).toBe('drawing');
  });

  it('defaults to walking when no movement question was asked', async () => {
    const { service } = setup();
    const pet = await service.confirm(service.loadExample(PREPARED_EXAMPLES[0]!));
    expect(pet.ok && pet.value.card.motion).toBe('walk');
  });

  it('discards an older interpretation when a newer request starts', async () => {
    const { service } = setup();
    const older = service.interpret({ text: 'A green dog' });
    const newer = service.interpret({ text: 'A purple cat' });
    const [a, b] = await Promise.all([older, newer]);
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.error.category).toBe('superseded');
    expect(b.ok).toBe(true);
    expect(service.current?.card.appearance.description).toBe('A purple cat');
  });

  it('rejects edits to a draft after reset', () => {
    const { service } = setup();
    const draft = service.loadExample(PREPARED_EXAMPLES[1]!);
    service.reset();
    const r = service.edit(draft, { kind: 'name', name: 'Late' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.category).toBe('superseded');
    expect(service.current).toBe(null);
  });

  it('returns an input error for an empty submission without calling the API', async () => {
    const { api, service } = setup();
    const r = await service.interpret({ text: '  ' });
    expect(r.ok).toBe(false);
    expect(api.calls.interpret).toBe(0);
  });
});
