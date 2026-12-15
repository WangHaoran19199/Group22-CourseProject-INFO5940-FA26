import { describe, expect, test, vi } from 'vitest';
import fc from 'fast-check';
import { camera, fit, progress } from '../../src/browser/ui/track-layout';
import { RaceCanvas } from '../../src/browser/ui/race-canvas';
import { RaceEngine } from '../../src/browser/engine/race-engine';
import { raceArb, setup } from './race-fixtures';

describe('pack camera',()=>{
  test('property: a sudden spread or resize cannot clip a racer or pennant',()=>{
    const distances = fc.tuple(...[0,1,2].map(()=>fc.integer({min:0,max:300})));
    fc.assert(fc.property(fc.integer({min:330,max:1500}),distances, distances,fc.boolean(),
      (w,first,next,reduced)=>{
        const old=camera(1060,first);
        const updated=camera(w,next,old,16,reduced);
        if(reduced) expect(updated).toEqual(camera(w,first,undefined,0,true));
        for(const d of next) {
          const x=(d-updated.left)*updated.scale;
          expect(x).toBeGreaterThanOrEqual(94-1e-8);
          expect(x).toBeLessThanOrEqual(w-94+1e-8);
          expect(Math.abs(Math.round(x)-x)).toBeLessThanOrEqual(.5);
          expect(progress(d)).toBe(d/300);
        }
      }));
  });
  test('property: fit keeps original aspect and time display only rounds',()=>{
    fc.assert(fc.property(fc.record({w:fc.integer({min:1,max:1200}),h:fc.integer({min:1,max:1200})}),raceArb,
      ({w,h},race)=>{
        const box=fit(w,h,98,87);
        expect(box.height).toBeLessThanOrEqual(87.00001);
        expect(box.width).toBeLessThanOrEqual(98.00001);
        expect(box.width/box.height).toBeCloseTo(w/h,8);
        const engine=new RaceEngine();
        engine.start(race); engine.advanceTo(42000);
        for (const {atMs} of engine.result()!.ranking) {
          expect(Math.abs(Number((atMs/1000).toFixed(3))*1000-atMs)).toBeLessThanOrEqual(.50001);
        }
      }));
  });
  test('overview stays fixed and goals clamp',()=>{
    expect(progress(301)).toBe(1);
    expect(progress(-20)).toBe(0);
    const c=camera(1060,[0,300,300],undefined,0,true);
    expect(-c.left*c.scale).toBeCloseTo(94);
    expect((300-c.left)*c.scale).toBeCloseTo(966);
  });
});

test('a skipped frame draws only current poses and keeps the three decoded images',async()=>{
  const drawImage=vi.fn(), rotate=vi.fn(), arc=vi.fn();
  const ctx = new Proxy({ drawImage, rotate, arc, measureText:()=>({width:20}) },
    {get:(target,key)=>Reflect.get(target,key) ?? (()=>{})});
  const node={clientWidth:1060,clientHeight:410,dataset:{},setAttribute:vi.fn(),getContext:()=>ctx};
  vi.stubGlobal('document',{createElement:()=>node});
  vi.stubGlobal('devicePixelRatio',1);
  vi.stubGlobal('matchMedia',()=>({matches:true}));
  vi.stubGlobal('Path2D',class {});
  vi.stubGlobal('Image',class { naturalWidth=100; naturalHeight=100; async decode() {} });
  try {
    const canvas=new RaceCanvas();
    const config=setup(1,['snack-stop','chase-burst']);
    const roster={setup:config,art:Object.fromEntries(config.racers.map(r=>[r.id,{url:r.id,motion:'walk' as const}]))};
    await canvas.load(roster,new AbortController().signal);
    const engine=new RaceEngine(()=>10);
    engine.start(config);
    const update=engine.advanceTo(18000);
    expect(update.events.some(e=>e.kind==='habit-start')).toBe(true);
    canvas.draw(roster,update.snapshot);
    expect(drawImage.mock.calls.map(call=>call[0].src)).toEqual(['p','you','h']);
    expect(arc).not.toHaveBeenCalled();
    const player=update.snapshot.racers.find(r=>r.id==='you')!;
    player.effect={kind:'cheer-boost',startSeq:20};
    canvas.draw(roster,update.snapshot);
    expect(arc).toHaveBeenCalledTimes(1);
    canvas.clear();
    canvas.draw(roster);
    expect(drawImage).toHaveBeenCalledTimes(6);
  } finally { vi.unstubAllGlobals(); }
});
