import type { Caption, CommentaryView } from '../session/ports';

type Job={line:Caption;current:()=>boolean};
export type Playback=(text:string,started:()=>void,done:(failed?:boolean)=>void)=>()=>void;

export const browserPlayback:Playback=(text,started,done)=>{
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang='en-US';
  utterance.onstart=started;
  utterance.onend=()=>done();
  utterance.onerror=()=>done(true);
  window.speechSynthesis.speak(utterance);
  return ()=>window.speechSynthesis.cancel();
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
  play(line:Caption,current:()=>boolean){
    if(!current()||this.status()==='unavailable') return;
    const job={line,current};
    if(this.busy){
      if(line.kind==='highlight') this.pending=job;
      return;
    }
    this.busy=job;
    const done=(failed=false)=>{
      if(this.busy!==job) return;
      this.failed=failed;
      const next=this.pending;
      this.busy=this.pending=this.cancel=undefined;
      this.changed();
      if(next) this.play(next.line,next.current);
    };
    try{
      const cancel=this.playback(line.text,()=>{
        if(this.busy===job&&!current()) this.stop();
      },done);
      if(this.busy===job) this.cancel=cancel;
      this.changed();
    }catch{done(true);}
  }
}
