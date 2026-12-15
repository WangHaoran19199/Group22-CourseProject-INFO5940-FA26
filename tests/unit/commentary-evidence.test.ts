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
