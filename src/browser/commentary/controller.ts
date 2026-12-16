import { phrases, type Cue } from '../../shared/commentary';
import { fail, ok, type Result } from '../../shared/result';
import type { RaceBrief, RaceUpdate, FinishRecord, RaceEvent } from '../engine/types';
import type { Caption, Commentary, CommentaryView, PreparedLines } from '../session/ports';
import type { Scenario } from '../session/commentary-mock';
import type { Transport } from '../client/commentary-api';
import { Evidence } from './evidence';
import type { Speaker } from './speech';

export class Controller implements Commentary {
  private listeners=new Set<()=>void>();
  private view:CommentaryView;
  private source?:Evidence;
  private round=new AbortController();
  private lines:Partial<Record<Cue,string>>={};
  private last=0;
  private elapsed=0;
  private snapshot?:RaceUpdate['snapshot'];
  private attempts=0;
  private leader?:string;
  private opening?:Caption;
  private active=false;
  private away=false;
  private live?:AbortController;
  private liveAt=0;
  private expiry?:ReturnType<typeof setTimeout>;
  private recap?:Promise<Result<Caption>>;
  constructor(private send:Transport, private speaker:Speaker, readonly scenario:Scenario={}) {
    this.view={raceId:null,captions:[],sound:true,voice:speaker.status(),error:null};
    speaker.changed=()=>this.publish({});
  }
  read(){return this.view;}
  subscribe(fn:()=>void){this.listeners.add(fn); return ()=>{this.listeners.delete(fn);};}
  private publish(patch:Partial<CommentaryView>){
    this.view={...this.view,...patch,voice:this.speaker.status()};
    this.listeners.forEach(fn=>fn());
  }
  private display(line:Caption,current=()=>true,parts=[line.text]){
    if(!current()) return;
    this.publish({captions:[line]});
    if(this.view.sound&&!this.away) this.speaker.play(line,current,parts);
  }
  setSound(sound:boolean){
    if(!sound) this.speaker.stop();
    this.publish({sound});
  }
  hidden(value:boolean){
    this.away=value;
    if(value){
      this.invalidate();
      this.speaker.stop();
      if(this.active && this.snapshot) this.publish({captions:[]});
    }
  }
  private invalidate(){
    clearTimeout(this.expiry);
    this.live?.abort();
    this.live=undefined;
    this.speaker.dropHighlight();
    if(this.view.captions[0]?.kind==='highlight') this.publish({captions:[]});
  }
  clearRace(){
    this.active=false;
    this.round.abort();
    this.invalidate();
    this.speaker.stop();
    this.recap=this.leader=this.source=undefined;
    this.opening=undefined;
    this.snapshot=undefined;
    this.last=this.elapsed=this.attempts=0;
    this.lines={};
    this.publish({raceId:null,captions:[],error:null});
  }
  async prepare(brief:RaceBrief):Promise<Result<PreparedLines>>{
    this.clearRace();
    const {signal}=this.round=new AbortController();
    const source=this.source=new Evidence(brief);
    const request=source.opening();
    this.publish({raceId:brief.raceId});
    try{
      const reply=await this.send(request,signal);
      if(signal.aborted) throw Error();
      request.cues.forEach((cue,i)=>{this.lines[cue]=phrases[cue][reply.picks[i]!]!;});
      const opening:Caption={raceId:brief.raceId,kind:'opening',text:source.render(this.lines.opening!,brief.playerId),
        refs:[],timeMs:0,priority:1};
      this.opening=opening;
      this.publish({mode:reply.mode});
      return ok({opening,routine:{...this.lines}});
    }catch{
      return fail('prepareLines',signal.aborted?'superseded':'provider','Unable to prepare the opening.');
    }
  }
  showOpening(raceId:string){
    const line=this.opening;
    if(!line || line.raceId!==raceId) return;
    this.opening=undefined;
    this.active=true;
    this.display(line,()=>this.active && !this.snapshot && this.view.raceId===raceId);
  }
  observe({snapshot:s,events}:RaceUpdate){
    if(!this.active||s.raceId!==this.view.raceId||s.timeMs<this.elapsed) return;
    this.elapsed=s.timeMs;
    if(this.live && this.elapsed-this.liveAt>3000) this.invalidate();
    if(s.phase==='finished'){
      this.active=false;
      this.invalidate();
      this.speaker.stop();
      this.publish({captions:[]});
      return;
    }
    const fresh=events.filter(e=>e.raceId===s.raceId && e.seq>this.last && e.atMs<=s.timeMs);
    const changes=fresh.filter(e=>e.kind==='pass'&&e.place===1);
    if(this.leader!==s.standings[0]||changes.length) this.invalidate();
    this.leader=s.standings[0];
    this.snapshot=s;
    this.speaker.cancelStale();
    const prev=this.view.captions[0];
    if(prev && (prev.kind==='opening' || s.timeMs-prev.timeMs>3000)) {
      if(prev.kind==='highlight') this.invalidate();
      else this.publish({captions:[]});
    }
    const routines:RaceEvent[]=[];
    for(const e of fresh){
      if(e.seq<=this.last) continue;
      this.last=e.seq;
      if(this.away) continue;
      if(e===changes.at(-1)) this.highlight(e,s.standings);
      if(s.timeMs-e.atMs<=1500 && (e.kind==='habit-start'||e.kind==='boost-start'||e.kind==='cheer-accepted')){
        routines.push(e);
      }
    }
    if(routines.length) this.routine(s,routines);
  }
  private routine(s:RaceUpdate['snapshot'],events:RaceEvent[]){
    const cheer=events.find(e=>e.kind==='cheer-accepted');
    // A highlight can replace the caption while the player's habit is still active.
    // Use the engine's effect identity, even when its start came in an earlier frame.
    if(cheer?.kind==='cheer-accepted'){
      const effect=s.racers.find(r=>r.id===cheer.racerId)?.effect;
      if(cheer.queued && effect && effect.kind!=='cheer-boost' && s.cheer==='queued'){
        const habit=this.renderCue(effect.kind,cheer.racerId);
        const queued=this.renderCue('queued',cheer.racerId);
        const first=effect.startSeq<cheer.seq;
        const refs=first?[effect.startSeq,cheer.seq]:[cheer.seq,effect.startSeq];
        const text=first?habit+' '+queued:queued+' '+habit;
        const sameUpdate=events.some(e=>e.seq===effect.startSeq);
        this.callRoutine(cheer,refs,text,sameUpdate?text:queued);
        return;
      }
      const boost=events.find(e=>e.kind==='boost-start' && e.cheerSeq===cheer.seq && e.racerId===cheer.racerId);
      if(!cheer.queued && boost){
        const text=this.renderCue('cheer',cheer.racerId)+' '+this.renderCue('boost',cheer.racerId);
        this.callRoutine(boost,[cheer.seq,boost.seq],text);
        return;
      }
    }
    for(const e of events){
      const cue=e.kind==='habit-start'?e.habit:e.kind==='boost-start'?'boost':
        e.kind==='cheer-accepted'?(e.queued?'queued':'cheer'):undefined;
      if(cue && this.lines[cue]) this.callRoutine(e,[e.seq],this.renderCue(cue,e.racerId));
    }
  }
  private renderCue(cue:Cue,id:string){
    return this.source!.render(this.lines[cue]!,id);
  }
  private callRoutine(event:RaceEvent,refs:number[],text:string,spoken=text){
    const line:Caption={raceId:event.raceId,kind:'routine',text,priority:1,refs,timeMs:event.atMs};
    // A spoken call may start well after its caption was published.
    const current=()=>{
      const s=this.snapshot;
      if(!this.active || !s || s.raceId!==event.raceId || this.away) return false;
      const effect=s.racers.find(r=>r.id===event.racerId)?.effect;
      if(event.kind==='cheer-accepted'){
        if(!event.queued) return s.cheer==='queued' || s.cheer==='active';
        return s.cheer==='queued' && (refs.length===1 || !!effect && refs.includes(effect.startSeq));
      }
      return effect?.startSeq===event.seq;
    };
    this.display(line,current,[spoken]);
  }
  private highlight(e:RaceEvent,order:readonly string[]){
    if(e.kind!=='pass'||this.attempts>=2||this.live||this.elapsed-e.atMs>3000) return;
    const request=this.source!.highlight(e,order);
    if(!request) return;
    this.attempts++;
    this.liveAt=e.atMs;
    const job=this.live=new AbortController();
    const start=performance.now()-(this.elapsed-e.atMs);
    const current=()=>this.active&&!job.signal.aborted&&!this.away&&this.leader===e.racerId&&
      this.elapsed-e.atMs<=3000&&performance.now()-start<=3000;
    this.expiry=setTimeout(()=>{if(this.live===job)this.invalidate();},3001-(this.elapsed-e.atMs));
    void this.send(request,job.signal).then(reply=>{
      if(!current()) return;
      this.display({raceId:e.raceId,kind:'highlight',priority:2,timeMs:e.atMs,refs:[e.seq],
        text:this.source!.render(phrases.pass[reply.picks[0]!]!,e.racerId,e.passedId)},current);
    }).catch(()=>{if(this.live===job)this.invalidate();});
  }
  finish(record:FinishRecord):Promise<Result<Caption>>{
    if(!this.source||record.raceId!==this.view.raceId) return Promise.resolve(fail('recap','superseded','Race closed.'));
    return this.recap??=this.summarize(record);
  }
  private async summarize(record:FinishRecord):Promise<Result<Caption>>{
    this.active=false;
    this.invalidate();
    this.speaker.stop();
    const {signal}=this.round;
    try{
      const {request,compose}=this.source!.recap(record);
      const reply=await this.send(request,signal);
      if(signal.aborted) throw Error();
      const {parts,text,refs}=compose(reply);
      const line:Caption={raceId:record.raceId,kind:'recap',priority:3,timeMs:record.ranking.at(-1)!.atMs,text,refs};
      this.display(line,undefined,parts);
      return ok(line);
    }catch{
      return fail('recap',signal.aborted?'superseded':'provider','Unable to prepare the recap.');
    }
  }
}
