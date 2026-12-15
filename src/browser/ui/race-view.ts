import { cheerEvidence, type RaceSnapshot } from '../engine/types';
import type { ScreenState, SessionPort } from '../session/ports';
import { h } from './dom';
import { RaceCanvas } from './race-canvas';
import { progress } from './track-layout';

const actions = {
  'snack-stop':'Snack break', 'post-scratch':'Scratching', 'nap-slowdown':'Sleepy…',
  'chase-burst':'Chasing!', 'cheer-boost':'Cheer boost!',
};
const button = (id:string,text:string,onclick:()=>void,style='btn-ghost') =>
  h('button',{type:'button',class:'btn '+style,text,'data-testid':id,onclick});
const text = (node:HTMLElement,value:string) => { if(node.textContent!==value) node.textContent=value; };

export class RaceView {
  readonly root = h('section',{class:'race','data-testid':'race',hidden:true});
  private clock=h('strong',{class:'race-clock'});
  private title=h('h2',{class:'race-title',tabindex:'-1'});
  private track=h('div',{class:'track'});
  private progress=h('div',{class:'distances','aria-label':'Course progress'});
  private labels=h('div',{class:'lane-labels'});
  private caption=h('div',{class:'calls','data-testid':'caption','aria-live':'polite'});
  private cheer=button('cheer','Cheer!',()=>this.press(),'btn-primary');
  private banner=h('div',{class:'race-banner','data-testid':'countdown'});
  private status=h('div',{class:'race-error',role:'alert',hidden:true});
  private results=h('section',{class:'results','data-testid':'results'});
  private footer=h('div',{class:'race-footer'},this.caption,this.cheer);
  private frame=0;
  private lastRace?:string;
  private lastPhase?:string;
  private cursor=0;
  private pressed=false;
  private cues = new Map<string, { marker:HTMLElement; place:HTMLElement; action:HTMLElement }>();
  private mode = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private readonly session:SessionPort,private readonly canvas:RaceCanvas) {
    this.cheer.setAttribute('aria-label','Cheer');
    this.track.append(this.labels,canvas.node,this.banner);
    this.root.append(h('div',{class:'race-heading'},button('race-back','← Back',()=>history.back()),
      this.title,this.clock),this.progress,this.track,this.results,this.footer,this.status);
  }
  private press() {
    const {phase,goAt,roster,update}=this.session.read();
    if(phase!=='racing'|| !roster || goAt===undefined || this.pressed || update?.snapshot.cheer!=='available') return;
    const atMs=performance.now()-goAt;
    performance.mark('cheer-input');
    this.pressed=true;
    this.cheer.disabled=true;
    this.cheer.textContent='Cheer sent!';
    this.session.dispatch({kind:'cheer',raceId:roster.setup.raceId,atMs});
  }
  clear() {
    cancelAnimationFrame(this.frame);
    this.frame=0;
    this.canvas.clear();
    this.labels.replaceChildren();
    this.progress.replaceChildren();
    this.results.replaceChildren();
    this.caption.replaceChildren();
    this.status.replaceChildren();
    this.cues.clear();
    this.lastRace=this.lastPhase=undefined;
    this.cursor=0;
    this.pressed=false;
    performance.clearMarks('race-terminal');
    performance.clearMarks('cheer-input');
  }
  private setup(s:Readonly<ScreenState>) {
    const {setup}=s.roster!;
    this.lastRace=setup.raceId;
    // Replay reuses this view. Each measurement must start with fresh marks.
    performance.clearMarks('race-terminal');
    performance.clearMarks('cheer-input');
    this.labels.replaceChildren();
    this.progress.replaceChildren(h('span',{class:'flag-start',text:'START'}),h('span',{class:'flag-end',text:'FINISH'}));
    this.results.replaceChildren();
    this.cursor=0;
    this.pressed=false;
    this.cues.clear();
    for(const r of setup.racers) {
      const you = r.id===setup.playerId;
      const marker=h('span',{class:'runner-marker',text:you?'YOU':r.name.slice(0,3).toUpperCase(),title:r.name});
      const place=h('b',{text:'–'});
      const action=h('span',{class:'lane-action','data-testid':'effect-'+r.id});
      const label=h('div',{class:'lane-tag'},h('div',{},place,h('strong',{text:r.name,title:r.name})),action);
      this.labels.append(label);
      this.progress.append(marker);
      this.cues.set(r.id,{marker,place,action});
    }
    this.title.focus();
  }
  private standings(s:Readonly<ScreenState>,snapshot?: RaceSnapshot) {
    for(const [id,cue] of this.cues) {
      const racer=snapshot?.racers.find(r=>r.id===id);
      cue.marker.style.left=`${progress(racer?.distance??0)*100}%`;
      text(cue.place, snapshot && snapshot.timeMs>0 ? `#${snapshot.standings.indexOf(id)+1}` : '–');
      const active=racer?.effect?.kind;
      text(cue.action,racer?.distance===300?'Finished':active?actions[active]:id===s.roster?.setup.playerId?'You':'Rival');
      cue.action.classList.toggle('effect',!!active);
    }
  }
  private places(s:Readonly<ScreenState>) {
    const record=s.record!, {setup,art}=s.roster!;
    const rows=record.ranking.map(row=>{
      const you=row.id===setup.playerId;
      return h('li',{class:you?'my-place':'','data-testid':'finish-row'},
        h('b',{text:'#'+row.place}),h('img',{alt:'',src:art[row.id]!.url}),
        h('strong',{text:row.name}),you && h('span',{class:'badge badge-sun',text:'You'}),
        row.tiebreak && h('small',{text:'Seeded tiebreak'}),h('time',{text:(row.atMs/1000).toFixed(3)+' s'}));
    });
    const evidence=cheerEvidence(record.events);
    this.results.replaceChildren(h('ol',{class:'placements'},...rows),
      h('p',{class:'finish-cheer','data-testid':'finish-cheer',text:{
        unused:'Cheer unused', 'no-boost':'Cheer accepted · finished before the boost',
        clipped:'Cheer boost cut short at the finish', boosted:'Cheer boost used',
      }[evidence]}),h('div',{class:'result-actions'},
        button('replay','Race again',()=>this.session.dispatch({kind:'replay'}),'btn-primary btn-big'),
        button('restart','Restart',()=>this.session.dispatch({kind:'restart'}))));
    this.title.focus();
  }
  render(s:Readonly<ScreenState>) {
    if (s.roster && this.lastRace!==s.roster.setup.raceId) this.setup(s);
    const finished=s.phase==='results', running=s.phase==='racing';
    const snapshot=s.update?.snapshot;
    const ms=snapshot?.timeMs??0;
    const changed=this.lastPhase!==s.phase;
    this.lastPhase=s.phase;
    this.root.dataset.phase=s.phase;
    this.track.hidden=this.progress.hidden=finished;
    this.results.hidden=!finished;
    this.cheer.hidden=!running;
    text(this.title,finished?'Official results':'Park Dash');
    text(this.clock,(ms/1000).toFixed(2)+' s');
    this.status.hidden=!s.error;
    if (s.error && !this.status.firstChild) {
      const operation=s.error.operation==='recap'?'Recap':s.error.operation==='confirmPet'?'Artwork':'Opening';
      this.status.append(h('span',{text:operation+' failed. '+s.error.message}));
      if(!finished) this.status.append(button('restart','Restart',()=>this.session.dispatch({kind:'restart'})));
    } else if(!s.error && this.status.firstChild) this.status.replaceChildren();
    const line=s.commentary.captions.find(c=>c.raceId===s.roster?.setup.raceId);
    const waiting=s.waiting==='recap'?'Preparing recap…':'Preparing opening…';
    text(this.caption,(s.commentary.voice==='unavailable'?'Voice unavailable · ':'')+
      (s.error?'':s.waiting?waiting+(s.longWait?' Still waiting…':''):line?.text??'Follow the action on the track!'));
    if (finished) {
      cancelAnimationFrame(this.frame);
      this.frame=0;
      if (changed) this.places(s);
      return;
    }
    if (!s.roster) return;
    this.standings(s,snapshot);
    this.banner.hidden=running && ms>=650;
    text(this.banner,running?'GO!':s.countdown?.toString()??'On your marks…');
    if (running && snapshot) {
      const cheer=snapshot.cheer;
      for(const e of s.update!.events) {
        if (e.seq<=this.cursor) continue;
        this.cursor=e.seq;
        if(e.kind==='cheer-accepted') this.pressed=true;
        if(e.kind==='boost-start' && cheer==='active' && ms-e.atMs<150 && !this.mode.matches)
          this.cheer.animate([{transform:'scale(1.07)'},{transform:'scale(1)'}],{duration:180});
      }
      this.cheer.dataset.state=cheer;
      this.cheer.disabled=this.pressed || cheer!=='available';
      text(this.cheer, { available:this.pressed?'Cheer sent!':'Cheer! ×1', queued:'◷ Cheer queued',
        active:'★ Cheer active',spent:'Cheer used',expired:this.pressed?'Cheer used':'Finished' }[cheer]);
      if (!this.frame) this.frame=requestAnimationFrame(this.animate);
    }
    if (!document.hidden) this.canvas.draw(s.roster,snapshot);
  }
  private animate=()=>{
    this.frame=0;
    const {goAt,phase}=this.session.read();
    if (phase==='racing' && goAt!==undefined) this.session.advanceTo(performance.now()-goAt);
  };
}
