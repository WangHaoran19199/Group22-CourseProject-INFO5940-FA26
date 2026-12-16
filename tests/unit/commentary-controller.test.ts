import { afterEach,test,expect,vi } from 'vitest';
import fc from 'fast-check';
import { Controller } from '../../src/browser/commentary/controller';
import { Speaker, browserPlayback, simulatedPlayback } from '../../src/browser/commentary/speech';
import { offline } from '../../src/browser/client/commentary-api';
import { brief } from '../../src/browser/session/race-setup';
import { RaceEngine } from '../../src/browser/engine/race-engine';
import type { RaceUpdate } from '../../src/browser/engine/types';
import type { Scenario } from '../../src/browser/session/commentary-mock';
import { setup,cheer } from './race-fixtures';
afterEach(()=>vi.useRealTimers());
async function start(options:Scenario={}) {
  vi.useFakeTimers();
  const send=vi.fn(offline(options));
  const c=new Controller(send,new Speaker(simulatedPlayback));
  const p=c.prepare(brief(setup(1,['snack-stop','chase-burst'])));
  await vi.advanceTimersByTimeAsync(500);
  expect((await p).ok).toBe(!options.fail || options.fail!=='prepareLines');
  c.showOpening('demo-1');
  return {c,send};
}
function update(seq:number,time:number,lead='you'):RaceUpdate{
  const other=lead==='you'?'p':'you';
  return {snapshot:{raceId:'demo-1',phase:'racing',racers:[],timeMs:time,standings:[lead,other,'h'],cheer:'available'},
    events:[{raceId:'demo-1',racerId:lead,kind:'pass',atMs:time,seq,passedId:other,place:1,passedPlace:2}]};
}
test.each([[1999,0,false],[2000,3000,true],[2000,3001,false]] as const)('event %i delay %i',async(t,delay,visible)=>{
  const {c,send}=await start({highlightMs:delay});
  c.observe(update(1,t));c.observe(update(1,t));
  await vi.advanceTimersByTimeAsync(delay);
  expect(c.read().captions[0]?.kind==='highlight').toBe(visible);
  expect(send).toHaveBeenCalledTimes(t===1999?1:2);
});
test('reversing twice in one update retires stale work and caps attempts',async()=>{
  const {c,send}=await start();
  c.observe(update(1,2000));
  const u=update(3,2400);
  c.observe({...u,events:[...update(2,2200,'p').events,...u.events]});
  await vi.advanceTimersByTimeAsync(300);
  expect(c.read().captions[0]?.refs).toEqual([3]);
  c.observe(update(4,2800,'p'));
  expect(c.read().captions).toEqual([]);
  expect(send).toHaveBeenCalledTimes(3);
});
test('a hidden race consumes missed events, replay rejects old work',async()=>{
  const {c,send}=await start();
  c.hidden(true);c.observe(update(1,2100));c.hidden(false);c.observe(update(1,2100));
  expect(send).toHaveBeenCalledTimes(1);
  c.observe(update(2,2300,'p'));
  c.clearRace();
  await vi.advanceTimersByTimeAsync(500);
  expect(c.read().raceId).toBeNull();
  expect(c.read().captions).toEqual([]);
});
test('required failures keep results separate and duplicate recap uses one call',async()=>{
  (await start({fail:'prepareLines'})).c.clearRace();
  const {c,send}=await start({fail:'recap'});
  const engine=new RaceEngine();
  engine.start(setup());engine.advanceTo(45000);
  const record=engine.result()!;
  const one=c.finish(record);
  expect(c.finish(record)).toBe(one);
  await vi.advanceTimersByTimeAsync(800);
  expect((await one).ok).toBe(false);
  expect(record.ranking).toHaveLength(3);
  expect(send).toHaveBeenCalledTimes(2);
});
test('generated delays and mute schedules leave the race unchanged',async()=>{
  await fc.assert(fc.asyncProperty(fc.integer({min:1,max:200}),fc.integer({min:0,max:5000}),fc.boolean(),async(seed,highlightMs,mute)=>{
    const {c,send}=await start({highlightMs});
    c.setSound(!mute);
    const base=new RaceEngine(), observed=new RaceEngine();
    const config=setup(seed,['snack-stop']);
    base.start(config);base.advanceTo(45000,[cheer(9500)]);
    c.observe(observed.start(config));
    for(let t=500;t<=45000&&!observed.result();t+=500){
      c.observe(observed.advanceTo(t,t===9500?[cheer(t)]:[]));
      await vi.advanceTimersByTimeAsync(500);
    }
    expect(observed.result()).toEqual(base.result());
    expect(send.mock.calls.length).toBeLessThanOrEqual(3);
    c.clearRace();
  }),{numRuns:25});
});
test('seed 2 holds a real lead call while cheer works, then describes the earlier snack pass',async()=>{
  const {c,send}=await start({highlightMs:2800});
  const engine=new RaceEngine();
  c.observe(engine.start(setup(2,['snack-stop','chase-burst'])));
  c.observe(engine.advanceTo(9400));
  expect(c.read().captions[0]?.text).toContain('bite');
  c.observe(engine.advanceTo(24400));
  expect(send.mock.calls.at(-1)?.[0].op).toBe('highlight');
  c.setSound(false);
  const next=engine.advanceTo(24700,[cheer(24500)]);
  expect(next.snapshot.cheer).toBe('active');
  c.observe(next);
  expect(c.read().captions[0]?.text).toContain('boost');
  c.observe(engine.advanceTo(45000));
  const pending=c.finish(engine.result()!);
  await vi.advanceTimersByTimeAsync(3000);
  expect((await pending).ok).toBe(true);
  expect(c.read().captions[0]?.text).toContain('Pepper passed Biscuit during the snack stop');
  expect(c.read().captions[0]?.kind).toBe('recap');
  expect(c.read().voice).not.toBe('playing');
});
test('simulation age invalidates a spoken lead even after a routine replaced its caption',async()=>{
  const {c}=await start();
  await vi.advanceTimersByTimeAsync(1200);
  c.observe(update(1,2000));
  await vi.advanceTimersByTimeAsync(220);
  expect(c.read().voice).toBe('playing');
  c.observe({snapshot:update(2,2300).snapshot,events:[{raceId:'demo-1',seq:2,atMs:2300,racerId:'you',kind:'cheer-accepted',queued:true}]});
  c.observe({snapshot:update(3,5001).snapshot,events:[]});
  expect(c.read().voice).not.toBe('playing');
});

test.each([false,true])('snack and queued cheer stay visible across adjacent updates (split=%s)',async split=>{
  const {c}=await start();
  const engine=new RaceEngine();
  c.observe(engine.start(setup(1,['snack-stop','chase-burst'])));
  await vi.advanceTimersByTimeAsync(9220);
  if(split) c.observe(engine.advanceTo(9230));
  c.observe(engine.advanceTo(9240,[cheer(9230)]));
  const line=c.read().captions[0]!;
  expect(line.text).toContain('stops for a bite');
  expect(line.text).toContain('Cheer queued');
  expect(line.refs).toEqual([1,2]);
  expect(c.read().voice).toBe('playing');
  c.setSound(false);
  expect(c.read().captions[0]).toEqual(line);
  c.clearRace();
});
test('queued cheer arriving first at the exact snack boundary keeps both facts until the next routine',async()=>{
  const {c}=await start();
  const engine=new RaceEngine();
  c.observe(engine.start(setup(1,['snack-stop','chase-burst'])));
  c.observe(engine.advanceTo(9240,[cheer(9220)]));
  expect(c.read().captions[0]).toMatchObject({refs:[1,2],text:'Cheer queued for Biscuit. Biscuit stops for a bite!'});
  c.observe(engine.advanceTo(10700));
  expect(c.read().captions[0]?.text).not.toContain('queued');
  c.clearRace();
});

test('seed 393 preserves the active snack behind a highlight and ignores repeated Cheer',async()=>{
  const {c}=await start();
  c.setSound(false);
  const engine=new RaceEngine();
  c.observe(engine.start(setup(393,['snack-stop','chase-burst'])));
  c.observe(engine.advanceTo(8940));
  expect(c.read().captions[0]?.text).toContain('bite');
  await vi.advanceTimersByTimeAsync(200);
  c.observe(engine.advanceTo(9140));
  expect(c.read().captions[0]?.kind).toBe('highlight');
  const next=engine.advanceTo(9200,[cheer(9190)]);
  c.observe(next);
  c.observe(next);
  expect(c.read().captions).toMatchObject([{refs:[2,5],text:'Biscuit stops for a bite! Cheer queued for Biscuit.'}]);
  c.clearRace();
});

test('one immediate Cheer and boost produce one matching utterance and caption',async()=>{
  const {c}=await start();
  await vi.advanceTimersByTimeAsync(1200);
  const play=vi.spyOn(Speaker.prototype,'play');
  try {
    const engine=new RaceEngine();
    c.observe(engine.start(setup(1,['snack-stop','chase-burst'])));
    const update=engine.advanceTo(5000,[cheer(4990)]);
    c.observe(update);
    c.observe(update);
    expect(c.read().captions[0]).toMatchObject({refs:[1,2],text:'A cheer for Biscuit! Biscuit gets a boost!'});
    expect(play).toHaveBeenCalledOnce();
    expect(play.mock.calls[0]![0]).toEqual(c.read().captions[0]);
  } finally {play.mockRestore();c.clearRace();}
});

test('a rival routine cannot displace the paired player facts in the same update',async()=>{
  const {c}=await start();
  const engine=new RaceEngine();
  c.observe(engine.start(setup(1,['snack-stop','chase-burst'])));
  const u=engine.advanceTo(9240,[cheer(9230)]);
  const rival={raceId:'demo-1',seq:3,atMs:9240,racerId:'p',kind:'habit-start',habit:'post-scratch'} as const;
  c.observe({...u,events:[...u.events,rival]});
  expect(c.read().captions[0]?.refs).toEqual([1,2]);
  c.clearRace();
});

test('the chase releases a delayed snack and ignores its late start callback',async()=>{
  vi.useFakeTimers();
  const starts:(()=>void)[]=[],calls:string[]=[];
  const cancel=vi.fn();
  const c=new Controller(offline({prepareMs:0}),new Speaker((text,begin,done)=>{
    if(text.includes('All eyes')) {begin();done();}
    else {starts.push(begin);calls.push(text);}
    return cancel;
  }));
  const config=setup(1,['snack-stop','chase-burst']);
  const pending=c.prepare(brief(config));
  await vi.advanceTimersByTimeAsync(1);
  expect((await pending).ok).toBe(true);
  c.showOpening(config.raceId);
  const engine=new RaceEngine();
  c.observe(engine.start(config));
  c.observe(engine.advanceTo(9240));
  c.observe(engine.advanceTo(10640));
  expect(cancel).toHaveBeenCalledOnce();
  expect(calls).toEqual(['Biscuit stops for a bite!','Biscuit picks up the chase!']);
  starts[0]!();
  expect(c.read().voice).toBe('playing');
  starts[1]!();
  expect(cancel).toHaveBeenCalledOnce();
  c.clearRace();
});

test.each(['hidden','muted','delayed'])('opening is race-scoped and plays at most once (%s)',async mode=>{
  vi.useFakeTimers();
  const cancel=vi.fn();
  const playback=vi.fn(()=>cancel);
  const c=new Controller(offline({prepareMs:0}),new Speaker(playback));
  const pending=c.prepare(brief(setup()));
  await vi.advanceTimersByTimeAsync(1);
  expect((await pending).ok).toBe(true);
  expect(playback).not.toHaveBeenCalled();
  c.showOpening('other');
  expect(c.read().captions).toEqual([]);
  if(mode==='hidden') c.hidden(true);
  if(mode==='muted') c.setSound(false);
  c.showOpening('demo-1');
  c.hidden(false);
  c.setSound(true);
  c.showOpening('demo-1');
  expect(c.read().captions[0]?.kind).toBe('opening');
  expect(playback).toHaveBeenCalledTimes(mode==='delayed'?1:0);
  c.observe(new RaceEngine().start(setup()));
  expect(cancel).toHaveBeenCalledTimes(mode==='delayed'?1:0);
  expect(c.read().captions).toEqual([]);
  c.clearRace();
});

test.each(['complete','mute','hide','replay','error'])('Biscuit recap speaks through the Cheer outcome unless interrupted: %s',async action=>{
  vi.useFakeTimers();
  const utterances:SpeechSynthesisUtterance[]=[];
  const cancel=vi.fn();
  vi.stubGlobal('SpeechSynthesisUtterance',class {constructor(readonly text:string){}});
  vi.stubGlobal('window',{speechSynthesis:{speak:(u:SpeechSynthesisUtterance)=>utterances.push(u),cancel}});
  const event={} as SpeechSynthesisEvent;
  try{
    const config=setup(4,['snack-stop','chase-burst']);
    const engine=new RaceEngine();
    engine.start(config);
    engine.advanceTo(45000,[cheer(9500)]);
    const send=vi.fn(offline({}));
    const c=new Controller(send,new Speaker(browserPlayback));
    const prepared=c.prepare(brief(config));
    await vi.advanceTimersByTimeAsync(500);
    expect((await prepared).ok).toBe(true);
    const recap=c.finish(engine.result()!);
    await vi.advanceTimersByTimeAsync(800);
    expect((await recap).ok).toBe(true);
    const parts=['Biscuit takes first!','Biscuit overtook Pepper.','Your cheer gave a speed boost.'];
    expect(c.read().captions[0]?.text).toBe(parts.join(' '));
    expect(utterances.map(u=>u.text)).toEqual(parts.slice(0,1));
    utterances[0]!.onstart!(event);
    utterances[0]!.onend!(event);
    expect(utterances.map(u=>u.text)).toEqual(parts.slice(0,2));
    expect(c.read().voice).toBe('playing');
    const second=utterances[1]!;
    second.onstart!(event);
    const end=second.onend!.bind(second,event);
    if(action==='complete'){
      end();
      expect(utterances.map(u=>u.text)).toEqual(parts);
      expect(c.read().voice).toBe('playing');
      utterances[2]!.onstart!(event);
      utterances[2]!.onend!(event);
    }else{
      if(action==='mute'){c.setSound(false);c.setSound(true);}
      if(action==='hide'){c.hidden(true);c.hidden(false);}
      if(action==='replay') c.clearRace();
      if(action==='error') second.onerror!({} as SpeechSynthesisErrorEvent);
      expect(cancel).toHaveBeenCalledTimes(action==='error'?0:1);
    }
    end(); // Stale callback must never start or repeat the last sentence.
    expect(utterances).toHaveLength(action==='complete'?3:2);
    expect(c.read().voice).toBe(action==='error'?'unavailable':'ready');
    if(action!=='replay') expect(c.read().captions[0]?.text).toBe(parts.join(' '));
    expect(send).toHaveBeenCalledTimes(2);
  }finally{vi.unstubAllGlobals();}
});
