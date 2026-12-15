import { expect, test } from 'vitest';
import fc from 'fast-check';
import { RaceEngine } from '../../src/browser/engine/race-engine';
import type { RaceEvent, RaceSetup, TimedInput } from '../../src/browser/engine/types';
import { cheer, raceArb, pressesArb, framesArb, setup } from './race-fixtures';

function run(config: RaceSetup, inputs: TimedInput[], frames: number[]) {
  const engine = new RaceEngine();
  const events: RaceEvent[] = [];
  let prior = engine.start(config).snapshot;
  let i = 0;
  for (const time of frames) {
    const start = i;
    while (i < inputs.length && inputs[i]!.atMs <= time) i++;
    const delta = engine.advanceTo(time, inputs.slice(start, i));
    events.push(...delta.events);
    for (const [index,r] of delta.snapshot.racers.entries()) {
      expect(r.distance).toBeGreaterThanOrEqual(prior.racers[index]!.distance);
      expect(r.distance).toBeLessThanOrEqual(300);
    }
    prior = delta.snapshot;
    expect(engine.advanceTo(time)).toEqual({ snapshot: prior, events: [] });
  }
  const result = engine.result()!;
  expect(result.events).toEqual(events);
  return result;
}

test('property: every partition and repeated press produces the same causal race', () => {
  fc.assert(fc.property(raceArb, pressesArb, framesArb, (config, inputs, frames) => {
    const result = run(config, inputs, frames);
    expect(result).toEqual(run(config, inputs.slice(0,1), [45000]));
    expect(result.ranking.map(r => r.id).sort()).toEqual(['h','p','you']);
    const finished = result.events.filter(e => e.kind === 'finish');
    expect(finished.map(e => e.racerId)).toEqual(result.ranking.map(r => r.id));
    const active = new Map<string,number>();
    const used = new Set<string>();
    let accepted = 0, boosted = 0;
    for (const [i,e] of result.events.entries()) {
      expect(e.seq).toBe(i+1);
      expect(e.atMs).toBeGreaterThanOrEqual(result.events[i-1]?.atMs ?? 0);
      if (e.kind === 'cheer-accepted') accepted++;
      if (e.kind === 'habit-start' || e.kind === 'boost-start') {
        expect(active.has(e.racerId)).toBe(false);
        active.set(e.racerId,e.seq);
        if (e.kind === 'habit-start') {
          const key = e.racerId + e.habit;
          expect(used.has(key)).toBe(false);
          used.add(key);
          const equipped = config.racers.find(r => r.id === e.racerId)!.habits;
          expect(equipped).toContain(e.habit);
          if (e.habit === 'chase-burst') {
            expect(e.targetId).not.toBe(e.racerId);
            const check = new RaceEngine();
            check.start(config);
            const { racers } = check.advanceTo(e.atMs,inputs).snapshot;
            const gap = racers.find(r => r.id === e.targetId)!.distance - racers.find(r => r.id === e.racerId)!.distance;
            expect(gap).toBeGreaterThan(0);
            expect(gap).toBeLessThanOrEqual(20);
          }
        } else {
          expect(result.events[e.cheerSeq-1]?.kind).toBe('cheer-accepted');
          boosted++;
        }
      }
      if (e.kind === 'boost-end' || e.kind === 'habit-end') {
        expect(active.get(e.racerId)).toBe(e.startSeq);
        active.delete(e.racerId);
      }
    }
    expect(active.size).toBe(0);
    expect(accepted).toBeLessThanOrEqual(1);
    expect(boosted).toBeLessThanOrEqual(accepted);
  }), {numRuns: 60});
});

function checkBoundary(config: RaceSetup, atMs: number) {
  const together = new RaceEngine();
  const split = new RaceEngine();
  together.start(config);
  split.start(config);
  const press = [cheer(atMs)];
  const expected = together.advanceTo(atMs, press);
  const first = split.advanceTo(atMs);
  expect(split.advanceTo(atMs)).toEqual({ snapshot: first.snapshot, events: [] });
  const second = split.advanceTo(atMs, press);
  expect([...first.events, ...second.events]).toEqual(expected.events);
  expect(second.snapshot).toEqual(expected.snapshot);
  expect(split.advanceTo(atMs, press).events).toEqual([]);

  const sameTime = expected.events.filter(e => e.atMs === atMs);
  const accepted = sameTime.findIndex(e => e.kind === 'cheer-accepted');
  expect(accepted).toBeGreaterThanOrEqual(0);
  expect(sameTime.findIndex(e => e.kind === 'habit-start')).toBeGreaterThan(accepted);
  together.advanceTo(45000);
  split.advanceTo(45000);
  expect(split.result()).toEqual(together.result());
}

test('a rival starting a snack at 8760 ms follows the player cheer', () => {
  const config = setup(0);
  const racers = config.racers.map(r => ({
    ...r, name: 'Pip', habits: r.id === 'p' ? ['snack-stop'] as const : [],
  }));
  checkBoundary({ ...config, racers }, 8760);
});

test('property: a frame on a habit boundary cannot change the order of a simultaneous cheer', () => {
  fc.assert(fc.property(raceArb, config => {
    const baseline = new RaceEngine();
    baseline.start(config);
    for (const event of baseline.advanceTo(45000).events) {
      if (event.kind === 'habit-start') checkBoundary(config, event.atMs);
    }
  }), { numRuns: 60 });
});

test('property: constant speed crossing oracle preserves unrounded ties and places', () => {
  const ms = fc.integer({ min: 29980, max: 29999 });
  fc.assert(fc.property(raceArb, fc.tuple(ms,ms,ms), (setup,times) => {
    const racers = setup.racers.map(r => ({ ...r, habits: [] }));
    const engine = new RaceEngine((_, id) => 300000 / times[racers.findIndex(r => r.id === id)]!);
    engine.start({ ...setup, racers });
    engine.advanceTo(31000);
    const sorted = [...times].sort((a,b) => a-b);
    for (const [i,r] of engine.result()!.ranking.entries()) {
      expect(r.atMs).toBeCloseTo(sorted[i]!, 6);
      expect(times[racers.findIndex(x => x.id === r.id)]).toBe(sorted[i]);
      expect(r.tiebreak).toBe(times.filter(t => t === sorted[i]).length > 1);
    }
  }));
});
