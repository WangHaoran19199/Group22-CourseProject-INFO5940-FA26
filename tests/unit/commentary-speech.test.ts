import {test,expect,vi} from 'vitest';
import {Speaker} from '../../src/browser/commentary/speech';
import type {Caption} from '../../src/browser/session/ports';
const line=(text:string,kind:Caption['kind']='highlight'):Caption=>({text,kind,raceId:'r',timeMs:0,refs:[],priority:1});
function fixture(){
  const calls:string[]=[],ends:(()=>void)[]=[];
  const stop=vi.fn();
  const s=new Speaker((text,start,end)=>{calls.push(text);ends.push(end);start();return stop;});
  return {s,stop,calls,ends};
}
test('only one waiting highlight survives, routine calls skip a busy voice',()=>{
  const {s,calls,ends}=fixture();
  s.play(line('first','routine'),()=>true);
  s.play(line('skip','routine'),()=>true);
  s.play(line('old'),()=>true);
  s.play(line('new'),()=>true);
  ends[0]!();
  expect(calls).toEqual(['first','new']);
});
test('stop clears queue, late callbacks cannot stop next playback',()=>{
  const {s,stop,calls,ends}=fixture();
  s.play(line('first'),()=>true);
  s.play(line('later'),()=>true);
  s.stop();
  s.play(line('next'),()=>true);
  ends[0]!();
  expect(s.status()).toBe('playing');
  expect(stop).toHaveBeenCalledOnce();
  expect(calls).toEqual(['first','next']);
});
test('check freshness again when the speaker frees up',()=>{
  const {s,calls,ends}=fixture();
  let current=true;
  s.play(line('first','routine'),()=>true);
  s.play(line('expired'),()=>current);
  current=false;
  ends[0]!();
  expect(calls).toEqual(['first']);
});
test('speech failure becomes unavailable',()=>{
  const s=new Speaker(()=>{throw Error();});
  s.play(line('test'),()=>true);
  expect(s.status()).toBe('unavailable');
});
