import { afterEach, expect, test, vi } from 'vitest';
import { Session } from '../../src/browser/session/session';
import { PetService } from '../../src/browser/pet/pet-service';
import { MockPetApi } from '../../src/browser/client/pet-api';
import { MockCommentary, type Scenario } from '../../src/browser/session/commentary-mock';
import type { EditorAction } from '../../src/browser/session/ports';

afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

async function game(scenario: Scenario = {}, drawn = false, loadArt=async():Promise<void>=>{}) {
  vi.useFakeTimers();
  const api = new MockPetApi(10);
  const commentary = new MockCommentary(scenario);
  const finish = vi.spyOn(commentary,'finish');
  let counter = 0;
  const session = new Session({ pet:new PetService(api,'test'), commentary, newId:()=>String(++counter),
    newSeed:()=>counter, now:()=>Date.now(), loadArt });
  const activation = session.read().activation;
  const edit = (action:EditorAction) => session.dispatch({ kind:'editor', action, activation, token:Symbol() });
  const start = () => session.dispatch({ kind:'start', activation:session.read().activation });
  if (drawn) {
    edit({kind:'interpret',input:{text:'dog with legs',drawing:{pngDataUrl:'data:image/png;base64,YQ==',strokeCount:2,width:80,height:80}}});
    await vi.advanceTimersByTimeAsync(11);
    expect(session.read().draft).toBeTruthy();
  } else edit({kind:'example',id:'example-dog'});
  edit({kind:'confirm'});
  await vi.advanceTimersByTimeAsync(1);
  expect(session.read().phase).toBe('ready');
  return {session,api,finish,edit,start,commentary};
}
test('prepared round publishes once, stale recap cannot land after replay', async () => {
  const {session,api,finish,start,edit,commentary} = await game();
  const clear = vi.spyOn(commentary,'clearRace');
  const pair = session.read().confirmed;
  start(); start();
  await vi.advanceTimersByTimeAsync(3500);
  session.dispatch({kind:'cheer',raceId:'1',atMs:2000});
  session.advanceTo(45000); session.advanceTo(45000);
  expect(session.read().record?.ranking).toHaveLength(3);
  expect(finish).toHaveBeenCalledTimes(1);
  session.dispatch({kind:'sound',enabled:false});
  session.dispatch({kind:'replay'});
  expect(clear).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(3500);
  expect(session.read()).toMatchObject({phase:'racing', confirmed:pair, roster:{setup:{raceId:'2',seed:2}},
    update:{events:[],snapshot:{cheer:'available'}}, commentary:{sound:false}});
  expect(api.calls).toEqual({transcribe:0,interpret:0,generateSprite:0});
  session.dispatch({kind:'back'}); session.dispatch({kind:'back'});
  edit({kind:'example',id:'example-owl'});
  expect(session.read().confirmed).toBe(pair);
  expect(clear).toHaveBeenCalledTimes(2);
  session.dispatch({kind:'restart'});
  expect(session.read().draft).toBeNull();
  expect(session.read().confirmed).toBeUndefined();
  expect(vi.getTimerCount()).toBe(0);
});
test('original art persists across same-revision edits, start requires reconfirmation', async () => {
  const {session,edit,start,api} = await game({},true);
  const sprite = session.read().confirmed!.sprite;
  edit({kind:'edit',change:{kind:'habits',habits:['nap-slowdown']}});
  start();
  expect(session.read().phase).toBe('creation');
  edit({kind:'confirm'});
  await vi.advanceTimersByTimeAsync(1);
  expect(session.read().confirmed?.sprite).toEqual(sprite);
  start();
  await vi.advanceTimersByTimeAsync(3600);
  session.advanceTo(45000);
  expect(session.read().phase).toBe('results');
  expect(api.calls.generateSprite).toBe(0);
});
test.each(['prepareLines','recap'] as const)('real wait deadlines and recovery for %s', async operation => {
  const {session,start} = await game(operation === 'prepareLines' ? {prepareMs:16000} : {recapMs:16000});
  start();
  if (operation === 'recap') {
    await vi.advanceTimersByTimeAsync(3450);
    session.advanceTo(45000);
  }
  await vi.advanceTimersByTimeAsync(4999);
  expect(session.read().longWait).toBeFalsy();
  await vi.advanceTimersByTimeAsync(1);
  expect(session.read().longWait).toBe(true);
  await vi.advanceTimersByTimeAsync(10000);
  expect(session.read().error?.operation).toBe(operation);
  await vi.advanceTimersByTimeAsync(2000);
  expect(session.read().waiting).toBeUndefined();
  if (operation === 'recap') {
    expect(session.read().record?.ranking).toHaveLength(3);
    session.dispatch({kind:'replay'});
    expect(session.read().phase).toBe('preparing');
  } else expect(session.read().update).toBeUndefined();
  session.dispatch({kind:'restart'});
  expect(session.read().phase).toBe('closed');
});
test('delayed, dropped and fast mock calls cannot write the official order', async () => {
  const results = [];
  for (const scenario of [{highlightMs:0},{highlightMs:9000},{fail:'highlight' as const}]) {
    const {session,start} = await game(scenario);
    start();
    await vi.advanceTimersByTimeAsync(3450);
    session.advanceTo(9300);
    session.dispatch({kind:'cheer',raceId:'1',atMs:9500});
    session.dispatch({kind:'visibility',hidden:true});
    await vi.advanceTimersByTimeAsync(5000);
    session.advanceTo(14500);
    session.dispatch({kind:'visibility',hidden:false});
    expect(session.read().commentary.captions).toEqual([]);
    session.advanceTo(45000);
    results.push(session.read().record);
    session.dispatch({kind:'exit'});
  }
  expect(results[0]?.ranking).toHaveLength(3);
  expect(results[1]).toEqual(results[0]);
  expect(results[2]).toEqual(results[0]);
});

test('two starts and a late prepare after Back leave the editor isolated', async () => {
  const {session,start,commentary} = await game({prepareMs:8000});
  const prepare = vi.spyOn(commentary,'prepare');
  start(); start();
  expect(prepare).toHaveBeenCalledTimes(1);
  session.dispatch({kind:'back'});
  await vi.advanceTimersByTimeAsync(16000);
  expect(session.read().phase).toBe('ready');
  expect(session.read().error).toBeUndefined();
  expect(session.read().commentary.captions).toHaveLength(0);
});
test('current recap failure preserves all official places', async () => {
  const {session,start} = await game({fail:'recap'});
  start();
  await vi.advanceTimersByTimeAsync(3450);
  session.advanceTo(45000);
  const record = session.read().record;
  await vi.advanceTimersByTimeAsync(1600);
  expect(session.read().record).toBe(record);
  expect(session.read().error?.operation).toBe('recap');
  session.dispatch({kind:'restart'});
});

test.each(['ready','failed','retired','timeout'])('opening waits for artwork (%s)',async outcome=>{
  let resolve!:()=>void,reject!:(reason:Error)=>void;
  const promise=new Promise<void>((yes,no)=>{resolve=yes;reject=no;});
  const art={resolve,reject,promise};
  const {session,start,commentary}=await game({},false,()=>art.promise);
  start();
  await vi.advanceTimersByTimeAsync(500);
  expect(session.read().phase).toBe('preparing');
  expect(commentary.read().captions).toEqual([]);
  expect(commentary.read().voice).toBe('simulated');
  if(outcome==='retired') session.dispatch({kind:'back'});
  if(outcome==='timeout') await vi.advanceTimersByTimeAsync(15000);
  if(outcome==='failed') art.reject(Error('decode failed'));
  else art.resolve();
  await vi.advanceTimersByTimeAsync(0);
  if(outcome==='ready'){
    expect(session.read().phase).toBe('countdown');
    expect(session.read().commentary.voice).toBe('playing');
    session.dispatch({kind:'visibility',hidden:true});
    session.dispatch({kind:'visibility',hidden:false});
    expect(session.read().commentary.captions[0]?.kind).toBe('opening');
    expect(session.read().commentary.voice).toBe('simulated');
    await vi.advanceTimersByTimeAsync(3000);
    expect(session.read().phase).toBe('racing');
    expect(session.read().commentary.captions).toEqual([]);
  }else{
    expect(commentary.read().captions).toEqual([]);
    expect(commentary.read().voice).toBe('simulated');
    if(outcome!=='retired') expect(session.read().error).toBeDefined();
  }
  session.dispatch({kind:'exit'});
});
