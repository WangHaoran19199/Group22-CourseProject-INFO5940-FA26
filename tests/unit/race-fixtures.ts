import fc from 'fast-check';
import { HABIT_IDS, type HabitId } from '../../src/shared/pet';
import { COURSE, type RaceSetup, type TimedInput } from '../../src/browser/engine/types';

export function setup(seed = 1, habits: readonly HabitId[] = [], raceId = 'demo-1'): RaceSetup {
  return { raceId, playerId: 'you', course: COURSE, seed, racers: [
    { id: 'p', name: 'Pepper', habits: ['post-scratch'] },
    { id: 'you', name: 'Biscuit', habits },
    { id: 'h', name: 'Hoot', habits: ['nap-slowdown'] },
  ] };
}
export function cheer(atMs: number, raceId = 'demo-1'): TimedInput {
  return { raceId, racerId: 'you', atMs, kind: 'cheer' };
}
export const habitsArb = fc.uniqueArray(fc.constantFrom(...HABIT_IDS), { maxLength: 2 });
export const raceArb = fc.tuple(fc.integer(), fc.tuple(habitsArb, habitsArb, habitsArb),
  fc.tuple(...[0,1,2].map(() => fc.constantFrom('Pip', 'Pip', 'Café', 'Luna 🌙', 'A'.repeat(24))))
).map(([seed, habits, names]): RaceSetup => {
  const config = setup(seed);
  return { ...config, racers: config.racers.map((r,i) => ({ ...r, habits: habits[i]!, name: names[i]! })) };
});
export const pressesArb = fc.array(fc.oneof(fc.integer({ min: 0, max: 40000 }),
  fc.constantFrom(0, 20, 9507, 29993, 29995, 30000)), { maxLength: 8 })
  .map(times => times.sort((a,b) => a-b).map(t => cheer(t)));
export const framesArb = fc.uniqueArray(fc.integer({ min: 1, max: 40000 }), { maxLength: 32 })
  .map(t => [...t.sort((a,b) => a-b), 45000]);
export const delayArb = fc.constantFrom(0, 17, 4999, 5000, 15000, 30000);
export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { resolve, promise };
}
