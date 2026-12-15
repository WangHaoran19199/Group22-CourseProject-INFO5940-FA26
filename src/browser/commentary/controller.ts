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
  private lastRoutine?:RaceEvent;
  private last=0;
  private elapsed=0;
  private attempts=0;
  private leader?:string;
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
  private display(line:Caption,current=()=>true,spoken=line){
    if(!current()) return;
    this.publish({captions:[line]});
    if(this.view.sound&&!this.away) this.speaker.play(spoken,current);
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
      if(this.active) this.publish({captions:[]});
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
    this.lastRoutine=undefined;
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
      this.active=true;
      this.publish({mode:reply.mode});
      this.display(opening);
      return ok({opening,routine:{...this.lines}});
    }catch{
      return fail('prepareLines',signal.aborted?'superseded':'provider','Unable to prepare the opening.');
    }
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
    const prev=this.view.captions[0];
    if(prev && s.timeMs-prev.timeMs>3000) {
      if(prev.kind==='highlight') this.invalidate();
      else this.publish({captions:[]});
    }
    for(const e of fresh){
      if(e.seq<=this.last) continue;
      this.last=e.seq;
      if(this.away) continue;
      if(e===changes.at(-1)) this.highlight(e,s.standings);
      const cue=e.kind==='habit-start'?e.habit:e.kind==='boost-start'?'boost':
        e.kind==='cheer-accepted'?(e.queued?'queued':'cheer'):undefined;
      if(!cue||!this.lines[cue]||s.timeMs-e.atMs>1500) continue;
      const line:Caption={raceId:s.raceId,kind:'routine',text:this.source!.render(this.lines[cue]!,e.racerId),
        priority:1,refs:[e.seq],timeMs:e.atMs};
      // A queued cheer and the habit blocking it can arrive in either order.
      // Preserve both captions without repeating the previous utterance.
      const prior=this.lastRoutine;
      const shown=this.view.captions[0];
      const sameRacer=prior?.racerId===e.racerId;
      const duringHabit=cue==='queued' && prior?.kind==='habit-start' &&
        s.racers.some(r=>r.id===e.racerId && r.effect?.startSeq===prior.seq);
      const sameStart=e.kind==='habit-start' && prior?.kind==='cheer-accepted' &&
        prior.queued && prior.atMs===e.atMs;
      this.lastRoutine=e;
      if(sameRacer && shown?.kind==='routine' && shown.refs.at(-1)===prior.seq && (duringHabit||sameStart)){
        this.display({...line,text:shown.text+' '+line.text,refs:[prior.seq,e.seq]},()=>true,line);
      }else this.display(line);
    }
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
      const line:Caption={raceId:record.raceId,kind:'recap',priority:3,timeMs:record.ranking.at(-1)!.atMs,...compose(reply)};
      this.display(line);
      return ok(line);
    }catch{
      return fail('recap',signal.aborted?'superseded':'provider','Unable to prepare the recap.');
    }
  }
}
