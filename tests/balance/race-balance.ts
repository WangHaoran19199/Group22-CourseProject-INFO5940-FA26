import { pathToFileURL } from 'node:url';
import { HABIT_IDS, type HabitId } from '../../src/shared/pet';
import { RaceEngine } from '../../src/browser/engine/race-engine';
import { COURSE, cheerEvidence, type RaceSetup } from '../../src/browser/engine/types';

export const sets: HabitId[][] = [[], ...HABIT_IDS.map(h=>[h]),
  ...HABIT_IDS.flatMap((h,i)=>HABIT_IDS.slice(i+1).map(other=>[h,other]))];

export function group(places: number[]) {
  if (places.length!==4 || !places.every(p=>[1,2,3].includes(p))) throw Error('Incomplete group');
  const timed=places.slice(1);
  return { better:Number(timed.some(p=>p<places[0]!)), timing:Number(new Set(timed).size>1) };
}
export function checkKey(seen:Set<string>,key:string) {
  if(seen.has(key)) throw Error('Duplicate group');
  seen.add(key);
}
export function review(better:number,timing:number,groups:number) {
  return { placement:better*10<groups, timing:timing*20<groups };
}
function simulate(setup:RaceSetup, press?:number) {
  const engine=new RaceEngine();
  engine.start(setup);
  engine.advanceTo(45000,press===undefined?[]:[{atMs:press,kind:'cheer',raceId:setup.raceId,racerId:setup.playerId}]);
  const record=engine.result();
  if(!record) throw Error('Incomplete race at seed '+setup.seed);
  return record;
}
function stats() {
  return {groups:0,better:0,timing:0,first:0,second:0,third:0,gains:0,losses:0,winsGained:0,winsLost:0,
    deltaMs:0,activations:0,missedChase:0,queued:0,full:0,clipped:0,noBoost:0,unused:0,ties:0};
}

export function run(seeds:number) {
  if (!Number.isInteger(seeds)||seeds<1) throw Error('Specify a positive seed count');
  const seen=new Set<string>(),durations:number[]=[];
  const totals=stats();
  const bySet:Record<string,ReturnType<typeof stats>>={};
  const extra={queued:0,eligible:0,repeats:0,examples:0,rotations:0,equalWins:[0,0,0],equal:0};
  const slots = [undefined,2000,15000,27000];
  for(const habits of sets) {
    const key=habits.join('+')||'none';
    const row=bySet[key]=stats();
    for(let seed=1;seed<=seeds;seed++) {
      const racers=[{id:'p',name:'Pepper',habits:['post-scratch'] as HabitId[]},
        {id:'you',name:'Player',habits},{id:'h',name:'Hoot',habits:['nap-slowdown'] as HabitId[]}];
      const config:RaceSetup={raceId:'trial',playerId:'you',racers,course:COURSE,seed};
      const trials=slots.map(press=>simulate(config,press));
      const players=trials.map(r=>r.ranking.find(p=>p.id==='you')!);
      const base=players[0]!;
      const flags=group(players.map(p=>p.place));
      checkKey(seen,key+':'+seed);
      row.groups++; row.better+=flags.better; row.timing+=flags.timing;
      for(const [i,race] of trials.entries()) {
        const me=players[i]!;
        durations.push(race.ranking[2]!.atMs/1000);
        if(me.place===1) row.first++;
        else if(me.place===2) row.second++;
        else row.third++;
        if(me.place<base.place) row.gains++;
        if(me.place>base.place) row.losses++;
        if(me.place===1 && base.place!==1) row.winsGained++;
        if(me.place!==1 && base.place===1) row.winsLost++;
        row.deltaMs+=me.atMs-base.atMs;
        if(race.ranking.some(r=>r.tiebreak)) row.ties++;
        const starts=race.events.filter(e=>e.racerId==='you' && e.kind==='habit-start');
        row.activations+=starts.length;
        if(habits.includes('chase-burst') && !starts.some(e=>e.kind==='habit-start'&&e.habit==='chase-burst')) row.missedChase++;
        if(race.events.some(e=>e.kind==='cheer-accepted' && e.queued)) row.queued++;
        switch(cheerEvidence(race.events)) {
          case 'unused': row.unused++; break;
          case 'no-boost': row.noBoost++; break;
          case 'clipped': row.clipped++; break;
          case 'boosted': row.full++; break;
        }
      }
      const first=trials[0]!.events.find(e=>e.racerId==='you' && e.kind==='habit-start');
      if(first && first.atMs+100<base.atMs) {
        extra.eligible++;
        const check=simulate(config,first.atMs+100);
        if(check.events.some(e=>e.kind==='cheer-accepted' && e.queued)) extra.queued++;
      }
      if(seed===1) {
        if(JSON.stringify(simulate(config))!==JSON.stringify(trials[0])) throw Error('Repeat mismatch '+key);
        extra.repeats++;
      }
      if(habits.length===0) {
        const equal=simulate({...config,racers:racers.map(r=>({...r,habits:[]}))});
        const winner=racers.findIndex(r=>r.id===equal.ranking[0]!.id);
        extra.equalWins[winner]=extra.equalWins[winner]!+1;
        extra.equal++;
        const dog={id:'you',name:'Biscuit',habits:['snack-stop','chase-burst'] as HabitId[]};
        for(const [index,player] of [dog,racers[0]!,racers[2]!].entries()) {
          const grid=[index===1?dog:racers[0]!,player,index===2?dog:racers[2]!];
          for(let shift=0;shift<3;shift++) {
            const rotated=grid.map((r,j)=>({...r,id:racers[(j+shift)%3]!.id}));
            simulate({...config,racers:rotated,playerId:rotated[1]!.id});
            if(shift===0) extra.examples++; else extra.rotations++;
          }
        }
      }
    }
    for(const k of Object.keys(row) as (keyof typeof row)[]) totals[k]+=row[k];
  }
  if(seen.size!==seeds*sets.length || durations.length!==seen.size*4) throw Error('Missing trials');
  durations.sort((a,b)=>a-b);
  const n=durations.length;
  const median=(durations[n/2-1]!+durations[n/2]!)/2;
  const within=durations.filter(t=>t>=26&&t<=35).length;
  return {seeds,totals,bySet,extra,review:review(totals.better,totals.timing,seen.size),
    duration:{n,median,p95:durations[Math.ceil(.95*n)-1],max:durations.at(-1),within,
      investigate:median<28 || median>33 || within/n<.95}};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(run(Number(process.argv[process.argv.indexOf('--seeds')+1]))));
}
