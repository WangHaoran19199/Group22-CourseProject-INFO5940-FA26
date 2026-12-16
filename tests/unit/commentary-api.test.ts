import { deferred } from "./race-fixtures";
import { once } from 'node:events';
import { test, expect, afterEach } from 'vitest';
import type { Server } from 'node:http';
import { createApp } from '../../src/server/app';
import { MockPetProvider } from '../../src/server/pets/provider';
import { liveProvider, type Provider } from '../../src/server/commentary/provider';
import { simulated, type Request } from '../../src/shared/commentary';

let server:Server;
afterEach(()=>{server?.closeAllConnections();server?.close();});
const data:Request={op:'highlight',cues:['pass'],order:[0,1,2],player:1,rival:0};
async function open(commentaryProvider?:Provider) {
  server=createApp({petProvider:new MockPetProvider(),commentaryProvider}).listen(0,'127.0.0.1');
  await once(server,'listening');
  const address=server.address();
  if(!address || typeof address==='string') throw Error();
  return (input:unknown,signal?:AbortSignal)=>fetch('http://127.0.0.1:'+address.port+'/api/commentary',{
    method:'POST',body:JSON.stringify(input),headers:{'Content-Type':'application/json'},signal});
}
test('offline by default, small typed messages only',async()=>{
  const post=await open();
  expect(await (await post(data)).json()).toEqual({...simulated(data),mode:'mock'});
  expect((await post({...data,raw:'input'})).status).toBe(400);
  expect((await post({...data,order:[0,0,2]})).status).toBe(400);
  expect((await post({raw:'x'.repeat(3000)})).status).toBe(413);
});
test('structured provider response and failure redaction',async()=>{
  let calls=0;
  const post=await open(liveProvider('test-only','test',async()=>{
    if(calls++) throw Error('test-only');
    return Response.json({output:[{content:[{type:'output_text',text:'{"picks":[1],"moment":-1}'}]}]});
  }));
  expect(await (await post(data)).json()).toEqual({mode:'live',picks:[1],moment:-1});
  const bad=await post(data);
  expect(bad.status).toBe(502);
  expect(await bad.text()).not.toContain('test-only');
  expect(calls).toBe(2);
});
test('disconnect aborts provider work',async()=>{
  const started=deferred<void>(),stopped=deferred<void>();
  const post=await open({mode:'mock',generate:(_,signal)=>new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>{stopped.resolve();reject(Error());});
    started.resolve();
  })});
  const abort=new AbortController();
  const pending=post(data,abort.signal).catch(()=>null);
  await started.promise;
  abort.abort();
  await stopped.promise;
  expect(await pending).toBeNull();
});
test('slow highlight expires without a retry',async()=>{
  const post=await open({mode:'mock',generate:(_,signal)=>new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(Error()));
  })});
  expect((await post(data)).status).toBe(504);
});

test('recap accepts one or two past habits without mixing pass or live cues',async()=>{
  const post=await open();
  const recap=(...moments:string[])=>post({...data,op:'recap',rival:-1,cues:['win','unused',...moments]});
  expect(await (await recap('pastScratch')).json()).toEqual({picks:[0,0,0],moment:2,mode:'mock'});
  expect((await recap('pastNap','pastChase')).status).toBe(200);
  for(const invalid of [['pastSnack','snackPass'],['pastNap','overtake'],['snack-stop'],
    ['pastChase','pastChase'],['pastChase','pastSnack','pastScratch']]){
    expect((await recap(...invalid)).status).toBe(400);
  }
  expect((await post({...data,op:'prepare',rival:-1,order:[],cues:['opening','pastNap']})).status).toBe(400);
});
