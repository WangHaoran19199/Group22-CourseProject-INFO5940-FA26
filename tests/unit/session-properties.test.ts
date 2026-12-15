import fc from 'fast-check';
import { expect, it, vi } from 'vitest';
import { MockPetApi } from '../../src/browser/client/pet-api';
import { PREPARED_EXAMPLES } from '../../src/browser/pet/examples';
import { PetService } from '../../src/browser/pet/pet-service';
import { MockCommentary } from '../../src/browser/session/commentary-mock';
import type { EditorAction, ScreenState } from '../../src/browser/session/ports';
import { Session } from '../../src/browser/session/session';

const choices = {
  creation: ['confirm', 'replace', 'retry'],
  ready: ['start', 'replace', 'start'],
  preparing: ['resolve', 'back', 'resolve'],
  countdown: ['go', 'back', 'go'],
  racing: ['advance', 'cheer', 'finish', 'mute', 'back', 'finish'],
  results: ['replay', 'resolve', 'back', 'restart'],
  closed: ['restart'],
} as const;

async function exercise(seed: number, commands: number[]) {
  vi.useFakeTimers();
  try {
    const pet = new PetService(new MockPetApi(1), 'session');
    const commentary = new MockCommentary({ prepareMs: 20, recapMs: 20 });
    const finish = vi.spyOn(commentary, 'finish');
    const observe = vi.spyOn(commentary, 'observe');
    const reset = vi.spyOn(pet, 'reset');
    let issued = 0;
    const session = new Session({ pet, commentary, newId: () => 'r' + ++issued,
      newSeed: () => seed, now: Date.now, loadArt: async () => {} });
    const edit = (action: EditorAction) => session.dispatch({ kind: 'editor',
      activation: session.read().activation, action, token: Symbol() });
    let example = 0, revision = 0, round = 0, recaps = 0, cursor = 0, time = 0;
    let cheered = false, sound = true;
    let phase: ScreenState['phase'] = 'creation';
    let id: string | undefined;
    const check = () => {
      const s = session.read();
      expect(s.phase).toBe(phase);
      expect(s.roster?.setup.raceId).toBe(id);
      expect(s.commentary.sound).toBe(sound);
      for (const caption of s.commentary.captions) expect(caption.raceId).toBe(id);
      expect(finish).toHaveBeenCalledTimes(recaps);
      expect(reset).toHaveBeenCalledTimes(phase === 'closed' ? 1 : 0);
      expect(s.draft).toBe(pet.current);
      expect(s.draft?.revision ?? 0).toBe(revision);
      if (phase === 'creation' || phase === 'closed') expect(s.confirmed).toBeUndefined();
      else {
        expect(s.confirmed?.revision).toBe(revision);
        expect(s.confirmed?.sessionId).toBe('session');
        expect(s.confirmed?.sprite).toEqual(PREPARED_EXAMPLES[example]!.sprite);
      }
      for (const [update] of observe.mock.calls) {
        expect(update.snapshot.raceId).toBe(id);
        for (const event of update.events) {
          expect(event.raceId).toBe(id);
          expect(event.seq).toBe(++cursor);
        }
      }
      observe.mockClear();
      if (phase === 'racing') {
        expect(s.update?.snapshot.timeMs).toBe(time);
        expect(s.update?.snapshot.cheer === 'available').toBe(!cheered);
      }
      if (phase === 'results') {
        expect(s.record?.raceId).toBe(id);
        expect(s.record?.events).toHaveLength(cursor);
        expect(s.record?.events.filter(e => e.kind === 'cheer-accepted')).toHaveLength(Number(cheered));
      } else expect(s.record).toBeUndefined();
    };
    check();
    for (const code of commands) {
      const actions: readonly string[] = choices[phase];
      const action = revision === 0 && phase === 'creation' ? 'replace' : actions[code % actions.length];
      switch (action) {
        case 'replace':
          if (revision) edit({ kind: 'confirm' }); // Supersede the pending confirmation.
          example = code % PREPARED_EXAMPLES.length;
          edit({ kind: 'example', id: PREPARED_EXAMPLES[example]!.id });
          revision++;
          phase = 'creation';
          break;
        case 'retry':
          edit({ kind: 'confirm' });
          edit({ kind: 'cancel' });
          edit({ kind: 'confirm' });
          phase = 'ready';
          break;
        case 'confirm': edit({ kind: 'confirm' }); phase = 'ready'; break;
        case 'start':
        case 'replay':
          if (action === 'start') session.dispatch({ kind: 'start', activation: session.read().activation });
          else session.dispatch({ kind: 'replay' });
          phase = 'preparing';
          id = 'r' + ++round;
          time = cursor = 0;
          cheered = false;
          break;
        case 'resolve':
          await vi.advanceTimersByTimeAsync(20);
          if (phase === 'preparing') phase = 'countdown';
          break;
        case 'go': await vi.advanceTimersByTimeAsync(3000); phase = 'racing'; break;
        case 'advance': time += 500; session.advanceTo(time); break;
        case 'cheer':
          session.dispatch({ kind: 'cheer', raceId: id!, atMs: time });
          cheered = true;
          break;
        case 'mute': sound = !sound; session.dispatch({ kind: 'sound', enabled: sound }); break;
        case 'finish':
          session.advanceTo(45000);
          session.advanceTo(45000);
          phase = 'results';
          recaps++;
          break;
        case 'back':
          session.dispatch({ kind: 'back' });
          phase = 'ready';
          id = undefined;
          break;
        case 'restart':
          session.dispatch({ kind: 'restart' });
          phase = 'closed';
          id = undefined;
          revision = 0;
          break;
      }
      await vi.advanceTimersByTimeAsync(0);
      check();
    }
    session.dispatch({ kind: 'restart' });
    session.dispatch({ kind: 'restart' });
    await vi.runAllTimersAsync();
    expect(reset).toHaveBeenCalledTimes(1);
    expect(session.read().phase).toBe('closed');
    expect(session.read().commentary.captions).toEqual([]);
  } finally {
    vi.useRealTimers();
  }
}

it('matches the session model after every legal command, including superseded completions', async () => {
  await fc.assert(fc.asyncProperty(fc.integer(), fc.array(fc.nat(11), { maxLength: 36, size: 'large' }), exercise),
    { examples: [[0, []], [1, [0, 2, 0, 0, 0, 1, 1, 3, 0, 2, 0, 0, 0, 2, 1, 3, 0]]] });
});
