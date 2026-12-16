import type { Caption, CommentaryView } from '../session/ports';

type Job={line:Caption;current:()=>boolean;started:boolean};
export type Playback=(text:string,started:()=>void,done:(failed?:boolean)=>void)=>()=>void;

export const browserPlayback:Playback=(text,started,done)=>{
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang='en-US';
  const synth=window.speechSynthesis;
  const requested=performance.now();
  let began=false;
  let closed=false;
  const release=()=>{
    closed=true;
    clearTimeout(timeout);
    utterance.onstart=utterance.onend=utterance.onerror=null;
  };
  const cancel=()=>{
    if(closed) return;
    release();
    synth.cancel();
  };
  // A browser can accept a line without ever starting it.
  const timeout=setTimeout(()=>{
    if(closed || began) return;
    cancel();
    done(true);
  },5000);
  utterance.onstart=()=>{
    if(closed) return;
    began=true;
    clearTimeout(timeout);
    started();
  };
  utterance.onend=()=>{
    if(closed) return;
    // Some engines return an immediate end with no start on silent failure.
    const silent=!began && performance.now()-requested<100;
    release();
    done(silent);
  };
  utterance.onerror=()=>{
    if(closed) return;
    release();
    done(true);
  };
  try{ synth.speak(utterance); }
  catch(error){ release(); throw error; }
  return cancel;
};
export const simulatedPlayback:Playback=(_,started,done)=>{
  started();
  const timer=setTimeout(done,1100);
  return ()=>clearTimeout(timer);
};

export class Speaker {
  changed=()=>{};
  private busy?:Job;
  private pending?:Job;
  private cancel?:()=>void;
  private failed=false;
  constructor(private playback:Playback,private unavailable:()=>boolean=()=>false){}
  status():CommentaryView['voice']{
    if(this.failed||this.unavailable()) return 'unavailable';
    if(this.busy) return 'playing';
    return this.playback===simulatedPlayback?'simulated':'ready';
  }
  stop(){
    const cancel=this.cancel;
    this.busy=this.pending=this.cancel=undefined;
    cancel?.();
    this.changed();
  }
  dropHighlight(){
    this.pending=undefined;
    if(this.busy?.line.kind==='highlight') this.stop();
  }
  // Retire only work the device has not begun. stop() also detaches late callbacks.
  cancelStale(){
    const job=this.busy;
    if(!job || job.started || job.current()) return;
    const next=this.pending;
    this.stop();
    if(next) this.play(next.line,next.current);
  }
  play(line:Caption,current:()=>boolean,parts:readonly string[]=[line.text]){
    if(!current()||this.unavailable()) return;
    const job={line,current,started:false};
    if(this.busy){
      if(line.kind==='highlight') this.pending=job;
      return;
    }
    // A transient failure belongs to the previous line. Never retry stale speech.
    this.failed=false;
    this.busy=job;
    const done=(failed=false)=>{
      if(this.busy!==job) return;
      this.failed=failed;
      const next=this.pending;
      this.busy=this.pending=this.cancel=undefined;
      this.changed();
      if(next && !failed) this.play(next.line,next.current);
    };
    // Keep one busy job for the whole recap. Only a successful end can start
    // the next sentence, so stopping the job also discards its unspoken tail.
    let index=0;
    const speak=(part:number)=>{
      const active=()=>this.busy===job && index===part;
      try{
        const cancel=this.playback(parts[part]!,()=>{
          if(!active()) return;
          this.cancelStale();
          if(active()) job.started=true;
        },failed=>{
          if(!active()) return;
          if(failed || part+1===parts.length) return done(failed);
          this.cancel=undefined;
          speak(++index);
        });
        if(active()) this.cancel=cancel;
        else if(!job.started && !current()) cancel();
      }catch{if(active()) done(true);}
    };
    speak(index);
    this.changed();
  }
}
