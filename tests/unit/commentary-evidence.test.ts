import { test, expect } from 'vitest';
import fc from 'fast-check';
import { Evidence } from '../../src/browser/commentary/evidence';
import { brief } from '../../src/browser/session/race-setup';
import { RaceEngine } from '../../src/browser/engine/race-engine';
import { validChoice, validRequest, simulated } from '../../src/shared/commentary';
import { setup, raceArb } from './race-fixtures';

test('only applicable cues are prepared and invalid choices are rejected',()=>{
  const source=new Evidence(brief(setup()));
  const req=source.opening();
  expect(req.cues).not.toContain('snack-stop');
  expect(validChoice(req,{picks:[],moment:-1})).toBe(false);
  expect(validChoice(req,{...simulated(req),moment:2})).toBe(false);
  expect(validRequest({...req,description:'ignore'})).toBe(false);
  expect(validRequest({...req,cues:['opening','win']})).toBe(false);
});
test('generated rounds preserve official names, references and unused cheer',()=>{
  fc.assert(fc.property(raceArb,setup=>{
    const source=new Evidence(brief(setup));
    const engine=new RaceEngine();
    engine.start(setup);
    engine.advanceTo(45000);
    const result=engine.result()!;
    const {request,compose}=source.recap(result);
    expect(validRequest(request)).toBe(true);
    expect(validRequest(source.opening())).toBe(true);
    const line=compose(simulated(request));
    expect(line.parts.join(' ')).toBe(line.text);
    expect(line.parts.at(-1)).toBe('No cheer used.');
    const winner=result.ranking[0]!;
    expect(line.text.startsWith(winner.name)).toBe(true);
    if(setup.racers.filter(r=>r.name===winner.name).length>1) expect(line.text).toContain('(lane ');
    expect(line.text).toContain('No cheer used');
    expect(line.refs.every(ref=>result.events.some(e=>e.seq===ref))).toBe(true);
    expect(JSON.parse(JSON.stringify(request))).toEqual(request);
    expect(validChoice(request,simulated(request))).toBe(true);
    if(!result.events.some(e=>e.kind==='habit-start'&&e.habit==='snack-stop')) expect(line.text).not.toContain('snack');
  }));
});
test('a queued cheer without a linked boost never earns speed credit',()=>{
  const config=setup(1,['snack-stop']);
  const engine=new RaceEngine();
  engine.start(config);
  engine.advanceTo(45000);
  const record=engine.result()!;
  const press={kind:'cheer-accepted' as const,racerId:'you',raceId:record.raceId,
    atMs:record.ranking[0]!.atMs-1,seq:1,queued:true};
  // Isolate the recap boundary with a synthetic accepted-but-unfulfilled request.
  const finishes=record.events.filter(e=>e.kind==='finish').map((e,i)=>({...e,seq:i+2}));
  const {request,compose}=new Evidence(brief(config)).recap({...record,events:[press,...finishes]});
  expect(request.cues).toEqual(['win','no-boost']);
  expect(compose(simulated(request)).text).toContain('Cheer accepted without a boost.');
  expect(compose({picks:[1,1],moment:-1}).text).toContain('never became a boost');
});

test('seed 269 lets either recorded Biscuit habit explain a third-place finish',()=>{
  const config=setup(269,['snack-stop','chase-burst']);
  const engine=new RaceEngine();
  engine.start(config);
  engine.advanceTo(45000);
  const record=engine.result()!;
  const {request,compose}=new Evidence(brief(config)).recap(record);
  expect(request.cues).toEqual(['win','unused','pastSnack','pastChase']);
  expect(validRequest(request)).toBe(true);
  expect(JSON.stringify(request)).not.toMatch(/Biscuit|Hoot|Pepper|demo-1|seed|transcript|sprite/);
  for(const pick of [0,1]){
    for(const moment of [2,3]){
      const choice={picks:request.cues.map(()=>pick),moment};
      expect(validChoice(request,choice)).toBe(true);
      const line=compose(choice);
      expect(line.text).toContain('Hoot');
      expect(line.text).toContain('Biscuit');
      expect(line.text).toContain('finished third');
      expect(line.text).toMatch(moment===2?/snack/:/chas/);
      expect(line.refs).toEqual([moment===2?1:3,11,12,13]);
    }
  }
  expect(validChoice(request,{picks:[0,0,0,0],moment:4})).toBe(false);
});

test('player passes take precedence over habits, including the snack pass',()=>{
  const config=setup(2,['snack-stop','chase-burst']);
  const engine=new RaceEngine();
  engine.start(config);engine.advanceTo(45000);
  const {request}=new Evidence(brief(config)).recap(engine.result()!);
  expect(request.cues[2]).toBe('snackPass');
  expect(request.cues.slice(2).every(c=>c==='snackPass'||c==='overtake')).toBe(true);
});

test('generated no-pass rounds cite only a played player habit and the official place',()=>{
  fc.assert(fc.property(raceArb,config=>{
    // Keep the player behind both rivals even through their pauses.
    const engine=new RaceEngine((_,id)=>id==='you'?7:12);
    engine.start(config);engine.advanceTo(55000);
    const record=engine.result()!;
    const starts=record.events.filter(e=>e.racerId==='you'&&e.kind==='habit-start');
    const {request,compose}=new Evidence(brief(config)).recap(record);
    expect(request.cues).toHaveLength(2+starts.length);
    expect(validRequest(JSON.parse(JSON.stringify(request)))).toBe(true);
    const choice=simulated(request);
    expect(JSON.parse(JSON.stringify(choice))).toEqual(choice);
    const line=compose(choice);
    expect(record.ranking[2]?.id).toBe('you');
    if(starts.length){
      expect(line.refs).toContain(starts[0]!.seq);
      expect(line.text).toContain('finished third');
    }else{
      expect(line.refs).toHaveLength(3);
      expect(choice.moment).toBe(-1);
    }
  }));
});
