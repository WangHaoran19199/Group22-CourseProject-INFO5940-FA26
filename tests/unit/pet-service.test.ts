import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { MockPetApi } from '../../src/browser/client/pet-api';
import { PREPARED_EXAMPLES } from '../../src/browser/pet/examples';
import { PetService } from '../../src/browser/pet/pet-service';
import { HABIT_IDS, type Drawing, type Sprite } from '../../src/shared/pet';
import { fail, ok, type Result } from '../../src/shared/result';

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
    expect(service.matchingArtwork(draft)).toEqual(pet.value.sprite);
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

  it('keeps the bundled artwork usable after a failed attempt to reinterpret edited source', async () => {
    const { api, service } = setup();
    const example = service.loadExample(PREPARED_EXAMPLES[0]!);
    vi.spyOn(api, 'interpret').mockResolvedValueOnce(fail('interpret', 'provider', 'Try again.'));
    expect((await service.interpret({ text: 'An edited example' })).ok).toBe(false);
    const previous = service.current;
    if (!previous) throw new Error('example draft lost');
    expect(previous.source).toEqual(example.source);
    expect(await service.confirm(previous)).toMatchObject({ ok: true, value: { sprite: example.sprite } });
    expect(api.calls.generateSprite).toBe(0);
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
    expect(service.matchingArtwork(draft.value)).toBeUndefined();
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
    expect(service.matchingArtwork(edited.value, first.value)).toBeUndefined();
    await service.confirm(edited.value, first.value);
    expect(api.calls.generateSprite).toBe(2);
  });

  it('matches the bundled sprite for any allowed habit-only edit', () => {
    fc.assert(fc.property(fc.uniqueArray(fc.constantFrom(...HABIT_IDS), { maxLength: 2 }), (habits) => {
      const { service } = setup();
      const draft = service.loadExample(PREPARED_EXAMPLES[0]!);
      const edited = service.edit(draft, { kind: 'habits', habits });
      if (!edited.ok) throw new Error('edit failed');
      expect(service.matchingArtwork(edited.value)).toEqual(draft.sprite);
    }));
  });

  it.each(['success', 'error'])('discards a cancelled image request that returns %s', async (outcome) => {
    const { api, service } = setup();
    const draft = await service.interpret({ text: 'A blue cat' });
    if (!draft.ok) throw new Error('interpret failed');
    let finish!: (result: Result<Sprite>) => void;
    const providerResult = new Promise<Result<Sprite>>((resolve) => { finish = resolve; });
    const generate = vi.spyOn(api, 'generateSprite').mockReturnValueOnce(providerResult);
    const controller = new AbortController();
    const abandoned = service.confirm(draft.value, undefined, controller.signal);
    const requestSignal = generate.mock.calls[0]?.[1];
    expect(requestSignal?.aborted).toBe(false);
    controller.abort();
    expect(requestSignal?.aborted).toBe(true);

    const revised = service.edit(draft.value, { kind: 'name', name: 'New cat' });
    if (!revised.ok) throw new Error('edit failed');
    const confirmed = await service.confirm(revised.value);
    if (!confirmed.ok) throw new Error('confirm failed');
    finish(outcome === 'error'
      ? fail('generateSprite', 'provider', 'Late failure.')
      : ok({ ...confirmed.value.sprite, sourceKey: 'old-artwork' }));

    expect(await abandoned).toMatchObject({ ok: false, error: { category: 'superseded' } });
    expect(service.current?.card.name).toBe('New cat');
    expect(service.current?.sprite).toEqual(confirmed.value.sprite);
  });

  it('cancels sprite generation when a prepared example replaces the draft', async () => {
    const { api, service } = setup();
    const draft = await service.interpret({ text: 'A blue cat' });
    if (!draft.ok) throw new Error('interpret failed');
    const generate = vi.spyOn(api, 'generateSprite');
    const signal = new AbortController();
    const older = service.confirm(draft.value, undefined, signal.signal);
    const example = service.loadExample(PREPARED_EXAMPLES[0]!);
    expect(generate.mock.calls[0]?.[1]?.aborted).toBe(true);
    expect(await older).toMatchObject({ ok: false, error: { category: 'superseded' } });
    expect(service.current).toBe(example);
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
