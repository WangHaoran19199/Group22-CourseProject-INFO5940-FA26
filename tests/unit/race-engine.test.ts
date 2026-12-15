import { describe, expect, it } from 'vitest';
import { RaceEngine, chaseTarget } from '../../src/browser/engine/race-engine';
import { cheerEvidence, type RaceSetup } from '../../src/browser/engine/types';
import { findExample } from '../../src/browser/pet/examples';
import { makeRoster, validateSetup } from '../../src/browser/session/race-setup';
import { cheer, setup } from './race-fixtures';

function pet(id: string) {
  const { card, sprite } = findExample(id)!;
  return { card: { ...card, motion: 'walk' as const, resolutions: [] }, sprite, revision: 1, sessionId: 's' };
}

function plain(seed = 1): RaceSetup {
  const config = setup(seed);
  return { ...config, racers: config.racers.map(r => ({ ...r, habits: [] })) };
}

describe('starting grid', () => {
  it.each([
    ['example-dog', 'Pepper', 'Hoot'],
    ['example-cat', 'Biscuit', 'Hoot'],
    ['example-owl', 'Pepper', 'Biscuit'],
  ])('substitutes rivals for %s by example or artwork', (id, first, last) => {
    const player = pet(id);
    for (const source of [id, undefined]) {
      const grid = makeRoster(player, source, 'r', 1);
      expect(grid.setup.racers.map(r => r.name)).toEqual([first, player.card.name, last]);
      expect(grid.art.you!.url).toBe(player.sprite.imageDataUrl);
    }
  });

  it('allows a shared name but rejects missing art or invalid racer data', () => {
    const player = pet('example-dog');
    player.card.name = 'Pepper';
    const { setup: grid } = makeRoster(player, undefined, 'r', 1);
    expect(grid.racers[0]!.name).toBe('Pepper');
    expect(() => makeRoster({ ...player, sprite: { ...player.sprite, imageDataUrl: '' } }, undefined, 'r', 1)).toThrow();
    const [a, b, c] = grid.racers;
    for (const racers of [[a,b], [a,a,c], [a,b,{ ...c, habits: ['bad'] }],
      [a,b,{ ...c, habits: ['snack-stop','snack-stop'] }]]) {
      expect(() => validateSetup({ ...grid, racers } as RaceSetup)).toThrow();
    }
    expect(() => validateSetup({ ...grid, playerId: 'missing' })).toThrow();
  });
});

describe('sequential effects', () => {
  it('resolves snack, chase and a single queued cheer in order', () => {
    const engine = new RaceEngine(() => 10);
    engine.start(setup(1, ['snack-stop','chase-burst']));
    const { events } = engine.advanceTo(14000, [cheer(9500), cheer(9501), cheer(13000)]);
    expect(events.filter(e => e.racerId === 'you' && e.kind !== 'pass')).toMatchObject([
      { atMs: 9000, kind: 'habit-start', habit: 'snack-stop' },
      { atMs: 9500, kind: 'cheer-accepted', queued: true },
      { atMs: 10400, kind: 'habit-end' },
      { atMs: 10400, kind: 'habit-start', habit: 'chase-burst', targetId: 'h' },
      { atMs: 12400, kind: 'habit-end' },
      { atMs: 12400, kind: 'boost-start' },
      { atMs: 13900, kind: 'boost-end' },
    ]);
    expect(cheerEvidence(events)).toBe('boosted');
    expect(engine.advanceTo(14000).events).toEqual([]);
  });

  it('rechecks the gap after eating', () => {
    const engine = new RaceEngine((_, id) => id === 'you' ? 9.6 : 10.4);
    engine.start(setup(1, ['snack-stop','chase-burst']));
    expect(engine.advanceTo(10900).events.filter(e => e.kind === 'habit-start')).toHaveLength(1);
  });

  it('requires a strict lead of at most 20 by an unfinished rival', () => {
    const target = (gap: number) => chaseTarget('a', [
      { id: 'a', distance: 100, place: 0 }, { id: 'b', distance: 100 + gap, place: 0 },
      { id: 'c', distance: 101, place: 1 },
    ]);
    expect([target(0), target(20), target(20.01)]).toEqual([undefined, 'b', undefined]);
  });

  it('retains a landmark crossed during a boost', () => {
    const engine = new RaceEngine(() => 10);
    engine.start(setup(1, ['snack-stop']));
    expect(engine.advanceTo(9500, [cheer(8000)]).events.slice(-2)).toMatchObject([
      { atMs: 9500, kind: 'boost-end' }, { atMs: 9500, kind: 'habit-start' },
    ]);
  });
});

describe('race clock', () => {
  it.each([[9507, 9520], [9500, 9500]])('accepts a press at %i', (press, start) => {
    const engine = new RaceEngine(() => 10);
    engine.start(plain());
    expect(engine.advanceTo(9520, [cheer(press)]).events).toMatchObject([
      { kind: 'cheer-accepted', atMs: press }, { kind: 'boost-start', atMs: start },
    ]);
  });

  it('distinguishes timed presses around a photo finish', () => {
    function race(at?: number) {
      const engine = new RaceEngine((_, id) => 300000 / (id === 'p' ? 29985 : id === 'you' ? 29995 : 30100));
      engine.start(plain());
      engine.advanceTo(31000, at === undefined ? [] : [cheer(at)]);
      return engine.result()!;
    }
    const result = race();
    expect(result.ranking.map(r => r.id)).toEqual(['p','you','h']);
    expect(result.ranking[0]!.atMs).toBeCloseTo(29985, 6);
    expect(result.ranking[1]!.atMs).toBeCloseTo(29995, 6);
    expect(cheerEvidence(result.events)).toBe('unused');
    expect(cheerEvidence(race(29993).events)).toBe('no-boost');
    expect(cheerEvidence(race(result.ranking[1]!.atMs).events)).toBe('unused');
    expect(cheerEvidence(race(29900).events)).toBe('clipped');
  });
});

it('ranks all three equal crossings reproducibly without awarding passes at the starting tie', () => {
  const run = (seed: number) => {
    const engine = new RaceEngine(() => 10);
    engine.start(plain(seed));
    engine.advanceTo(29980);
    expect(engine.result()).toBeUndefined();
    const terminal = engine.advanceTo(30100);
    expect(terminal.events.map(e => e.kind)).toEqual(['finish', 'finish', 'finish']);
    expect(engine.advanceTo(30100).events).toEqual([]);
    const record = engine.result()!;
    expect(record.ranking.every(r => r.tiebreak)).toBe(true);
    expect(record.ranking.map(r => r.id)).toEqual(terminal.snapshot.standings);
    return record;
  };
  expect(run(5)).toEqual(run(5));
});
