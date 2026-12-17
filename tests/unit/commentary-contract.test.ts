import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import fc from 'fast-check';
import { RaceEngine } from '../../src/browser/engine/race-engine';
import { cheerEvidence, type FinishRecord, type RaceBrief, type RaceUpdate } from '../../src/browser/engine/types';
import { MockCommentary } from '../../src/browser/session/commentary-mock';
import { brief, publicRecord, publicUpdate } from '../../src/browser/session/race-setup';
import { cheer, pressesArb, raceArb, setup } from './race-fixtures';

const doc = readFileSync('aidlc-docs/construction/u-01/functional-design/domain-entities.md','utf8');
const sample: { brief: RaceBrief; update: RaceUpdate; record: FinishRecord } =
  JSON.parse(doc.split('### Mock exchange')[1]!.split('```json')[1]!.split('```')[0]!);
afterEach(() => vi.useRealTimers());
async function open(options = {}, raceBrief = sample.brief) {
  vi.useFakeTimers();
  const mock = new MockCommentary(options);
  const promise = mock.prepare(raceBrief);
  await vi.advanceTimersByTimeAsync(450);
  expect((await promise).ok).toBe(true);
  expect(mock.read().captions).toEqual([]);
  mock.showOpening('unrelated');
  expect(mock.read().captions).toEqual([]);
  mock.showOpening(raceBrief.raceId);
  expect(mock.read().captions[0]?.kind).toBe('opening');
  return mock;
}
test('a split 9220 ms cheer publishes the same queued cheer, snack and mock caption', async () => {
  const config = setup(1, ['snack-stop', 'chase-burst']);
  async function play(split: boolean) {
    const engine = new RaceEngine();
    const mock = await open({ noVoice: true }, brief(config));
    mock.observe(publicUpdate(engine.start(config)));
    const updates: RaceUpdate[] = [];
    function deliver(update: RaceUpdate) {
      const delta = publicUpdate(update);
      mock.observe(delta);
      updates.push(delta);
    }
    if (split) deliver(engine.advanceTo(9220));
    deliver(engine.advanceTo(9220, [cheer(9220)]));
    const snapshot = updates.at(-1)!.snapshot;
    const captions = mock.read().captions;
    mock.clearRace();
    engine.advanceTo(45000);
    return { events: updates.flatMap(u => u.events), snapshot, captions, record: engine.result() };
  }

  const together = await play(false);
  const split = await play(true);
  expect(together.events).toMatchObject([
    { seq: 1, atMs: 9220, kind: 'cheer-accepted', queued: true },
    { seq: 2, atMs: 9220, kind: 'habit-start', habit: 'snack-stop' },
  ]);
  expect(together.snapshot.cheer).toBe('queued');
  expect(together.captions).toMatchObject([{ timeMs: 9220, refs: [2], text: 'Biscuit stops for a bite!' }]);
  expect(together.record?.ranking).toHaveLength(3);
  expect(split).toStrictEqual(together);
});

test('synthetic exchange preserves the 19 ordered facts and binds routines once', async () => {
  const mock = await open();
  const { record, update } = sample;
  expect(publicRecord(record)).toEqual(record);
  expect(publicUpdate(update)).toEqual(update);
  expect(record.events.map(e => e.seq)).toEqual(Array.from({length:19},(_,i)=>i+1));
  expect(record.events.map(e=>e.atMs)).toEqual(record.events.map(e=>e.atMs).sort((a,b)=>a-b));
  expect(cheerEvidence(record.events.slice(0,3))).toBe('unused');
  expect(cheerEvidence(update.events)).toBe('unused');
  expect(cheerEvidence(record.events.slice(0,6))).toBe('no-boost');
  mock.observe(update);
  const line = mock.read().captions[0]!;
  expect(line.refs).toEqual([6]);
  mock.observe(update);
  mock.setSound(false);
  expect(mock.read().voice).toBe('simulated');
  expect(mock.read().captions[0]).toBe(line);
  mock.setSound(true);
  expect(mock.read().voice).toBe('simulated');
  const recap = mock.finish(record);
  expect(mock.read().captions).toEqual([]);
  mock.clearRace();
  expect((await recap).ok).toBe(false);
  expect(mock.read().raceId).toBeNull();
});
test('two lead changes invalidate a pending claim even if the original leader returns', async () => {
  const mock = await open({ noVoice:true });
  const update = { ...sample.update, events:[sample.record.events[1]!] };
  mock.observe(update);
  mock.observe({events:[],snapshot:{...update.snapshot,standings:['h','p','b']}});
  mock.observe(update);
  await vi.advanceTimersByTimeAsync(1300);
  expect(mock.read().captions.some(c=>c.kind==='highlight')).toBe(false);
  expect(mock.read().voice).toBe('unavailable');
  mock.observe({...update,snapshot:{...update.snapshot,phase:'finished'}});
  expect(mock.read().captions).toEqual([]);
  const recap = mock.finish(sample.record);
  await vi.advanceTimersByTimeAsync(1600);
  expect((await recap).ok).toBe(true);
  expect(mock.read().captions[0]?.kind).toBe('recap');
});
test('property: public JSON survives round trips and drops nested private data', () => {
  fc.assert(fc.property(raceArb,pressesArb,(setup,inputs) => {
    const engine = new RaceEngine();
    engine.start(setup);
    const mid = engine.advanceTo(10500,inputs);
    engine.advanceTo(45000,inputs.filter(e=>e.atMs>10500));
    const record = engine.result()!;
    const copies = [brief(setup), publicUpdate(mid), publicRecord(record)];
    expect(JSON.parse(JSON.stringify(copies))).toStrictEqual(copies);
    const inject = (value: unknown): any => Array.isArray(value) ? value.map(inject)
      : typeof value === 'object' && value ? { ...Object.fromEntries(Object.entries(value).map(([k,v])=>[k,inject(v)])),
          sessionId:'secret', transcript:'secret', imageDataUrl:'secret', raw:'secret', sourceKey:'secret' } : value;
    expect([brief(inject(setup)),publicUpdate(inject(mid)),publicRecord(inject(record))]).toStrictEqual(copies);
    expect(copies[0]).not.toHaveProperty('seed');
    expect(mid.events).toEqual(record.events.slice(0,mid.events.length));
  }));
});
