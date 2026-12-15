import {test,expect,vi} from 'vitest';
import {Speaker,browserPlayback} from '../../src/browser/commentary/speech';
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

test('a failed line does not disable the next eligible line or revive a queued call',()=>{
  const calls:string[]=[];
  let finish:(failed?:boolean)=>void=()=>{};
  const s=new Speaker((text,start,end)=>{
    calls.push(text);
    finish=end;
    start();
    return ()=>{};
  });
  s.play(line('first','routine'),()=>true);
  s.play(line('queued'),()=>true);
  finish(true);
  expect(s.status()).toBe('unavailable');
  expect(calls).toEqual(['first']);
  s.play(line('new'),()=>true);
  expect(calls).toEqual(['first','new']);
  expect(s.status()).toBe('playing');
  finish();
  expect(s.status()).toBe('ready');
});

test('browser speech handles instant end, missing start, cancellation and a healthy next line',()=>{
  vi.useFakeTimers();
  let utterance:SpeechSynthesisUtterance;
  const cancel=vi.fn();
  vi.stubGlobal('SpeechSynthesisUtterance',class {});
  vi.stubGlobal('window',{speechSynthesis:{speak:(u:SpeechSynthesisUtterance)=>{utterance=u;},cancel}});
  const event={} as SpeechSynthesisEvent;
  try {
    const s=new Speaker(browserPlayback);
    s.play(line('silent'),()=>true);
    vi.advanceTimersByTime(5);
    utterance!.onend!(event);
    expect(s.status()).toBe('unavailable');
    s.play(line('no start'),()=>true);
    vi.advanceTimersByTime(5000);
    expect(cancel).toHaveBeenCalledOnce();
    expect(s.status()).toBe('unavailable');
    s.play(line('muted'),()=>true);
    s.stop();
    vi.advanceTimersByTime(5100);
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(s.status()).toBe('ready');
    s.play(line('working'),()=>true);
    utterance!.onstart!(event);
    vi.advanceTimersByTime(6000);
    expect(s.status()).toBe('playing');
    utterance!.onend!(event);
    expect(s.status()).toBe('ready');
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
