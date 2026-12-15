import { phrases, type Cue, type Choice, type Request } from '../../shared/commentary';
import { cheerEvidence, type RaceBrief, type RaceEvent, type FinishRecord } from '../engine/types';

export class Evidence {
  private ids:string[];
  private names=new Map<string,string>();
  constructor(readonly brief:RaceBrief) {
    this.ids=brief.racers.map(r=>r.id);
    brief.racers.forEach(({id,name},i)=>this.names.set(id,
      brief.racers.some(r=>r.id!==id && r.name===name) ? name+' (lane '+(i+1)+')' : name));
  }
  request(op:Request['op'],cues:Cue[],order:readonly string[]=[],rival=''):Request {
    return {op,cues,order:order.map(id=>this.ids.indexOf(id)),player:this.ids.indexOf(this.brief.playerId),rival:this.ids.indexOf(rival)};
  }
  opening() {
    return this.request('prepare',['opening',...new Set(this.brief.racers.flatMap(r=>r.habits)),'cheer','queued','boost']);
  }
  render(template:string,a:string,b?:string) {
    return template.replace(/\{([AB])\}/g,(_,key)=>this.names.get(key==='A'?a:b!)!);
  }
  highlight(e:RaceEvent, order:readonly string[]) {
    const p=this.brief.playerId;
    if (e.kind!=='pass'||e.raceId!==this.brief.raceId||e.atMs<2000||e.place!==1||e.passedPlace<=1||
        e.racerId!==order[0]||!order.includes(e.passedId)||e.passedId===e.racerId||
        (e.racerId!==p && e.passedId!==p)) return;
    return this.request('highlight',['pass'],order,e.racerId===p?e.passedId:e.racerId);
  }
  recap(record:FinishRecord) {
    const {events,ranking}=record;
    const snacks=new Map<string,number>();
    const moments=new Map<'snackPass'|'overtake',{a:string;b:string;refs:number[]}>();
    for (const e of events) {
      if (e.raceId!==this.brief.raceId) throw Error('Wrong race');
      if (e.kind==='habit-start' && e.habit==='snack-stop') snacks.set(e.racerId,e.seq);
      if (e.kind==='habit-end' && snacks.get(e.racerId)===e.startSeq) snacks.delete(e.racerId);
      if (e.kind!=='pass'||![e.racerId,e.passedId].includes(this.brief.playerId)) continue;
      const stop=snacks.get(e.passedId);
      moments.set(stop?'snackPass':'overtake',{a:e.racerId,b:e.passedId,refs:stop?[stop,e.seq]:[e.seq]});
    }
    const extra=[...moments.keys()].sort().reverse();
    const evidence=cheerEvidence(events);
    const request=this.request('recap',['win',evidence,...extra],ranking.map(r=>r.id));
    return {request, compose:({picks,moment}:Choice)=>{
      const refs=events.filter(e=>['finish','cheer-accepted','boost-start','boost-end'].includes(e.kind)).map(e=>e.seq);
      const parts=[this.render(phrases.win[picks[0]!]!,ranking[0]!.id)];
      if (moment>=2) {
        const key=extra[moment-2]!;
        const fact=moments.get(key)!;
        parts.push(this.render(phrases[key][picks[moment]!]!,fact.a,fact.b));
        refs.push(...fact.refs);
      }
      parts.push(phrases[evidence][picks[1]!]!);
      return {text:parts.join(' '),refs:refs.sort((a,b)=>a-b)};
    }};
  }
}
