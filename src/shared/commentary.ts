// The wire format has no free-text fields. Lane numbers are local to this race.
export const phrases = {
  opening: ['All eyes on {A}. Ready, set…', 'Here comes {A}! On your marks…'],
  'snack-stop': ['{A} stops for a bite!', 'Snack break for {A}!'],
  'chase-burst': ['{A} picks up the chase!', 'Here comes {A} in pursuit!'],
  'post-scratch': ['{A} stops to scratch!', 'Scratch break for {A}!'],
  'nap-slowdown': ['{A} gets sleepy!', 'A sleepy slowdown for {A}!'],
  queued: ['Cheer queued for {A}.', 'Hold that cheer for {A}!'],
  cheer: ['A cheer for {A}!', 'The crowd cheers for {A}!'],
  boost: ['{A} gets a boost!', 'A burst of speed for {A}!'],
  pass: ['{A} passes {B} for first!', '{A} slips past {B} to lead!'],
  win: ['{A} takes first!', 'First place goes to {A}!'],
  snackPass: ['{A} passed {B} during the snack stop.', 'While {B} ate, {A} moved past.'],
  overtake: ['{A} overtook {B}.', '{B} fell behind {A}.'],
  unused: ['No cheer used.', 'The cheer went unused.'],
  'no-boost': ['Cheer accepted without a boost.', 'The cheer never became a boost.'],
  clipped: ['The finish cut the boost short.', 'The boost lasted to the line.'],
  boosted: ['Your cheer gave a speed boost.', 'The cheer triggered a full boost.'],
} as const;
export type Cue = keyof typeof phrases;
export type Request = { op:'prepare'|'highlight'|'recap'; cues:Cue[]; order:number[]; player:number; rival:number };
export type Choice = { picks:number[]; moment:number };
export type Reply = Choice & { mode:'mock'|'live' };
const lane = (x:unknown):x is number => x===0 || x===1 || x===2;
const keys = (x:unknown, names:string[]) => !!x && typeof x==='object' && !Array.isArray(x)
  && Object.keys(x).length===names.length && names.every(k=>Object.hasOwn(x,k));
export function validRequest(x:unknown): x is Request {
  if (!keys(x,['op','cues','order','player','rival'])) return false;
  const {op,cues,order,player,rival}=x as Request;
  if (!Array.isArray(cues) || !cues.length || cues.length>8 ||
      !cues.every(c=>typeof c==='string' && Object.hasOwn(phrases,c)) ||
      new Set(cues).size!==cues.length || !lane(player) || !Array.isArray(order)) return false;
  if (op==='prepare') return order.length===0 && rival===-1 && cues[0]==='opening' &&
    cues.slice(1).every(c=>['snack-stop','post-scratch','nap-slowdown','chase-burst','queued','cheer','boost'].includes(c));
  if (order.length!==3 || !order.every(lane) || new Set(order).size!==3) return false;
  if (op==='highlight') return cues.length===1 && cues[0]==='pass' && lane(rival) &&
    rival!==player && (order[0]===player || order[0]===rival);
  return op==='recap' && rival===-1 && cues[0]==='win' && cues.length>=2 &&
    ['unused','no-boost','clipped','boosted'].includes(cues[1]!) &&
    cues.slice(2).every(c=>c==='overtake'||c==='snackPass');
}
export function validChoice(req:Request, value:unknown):value is Choice {
  if (!keys(value,['picks','moment'])) return false;
  const {picks,moment}=value as Choice;
  return Array.isArray(picks) && picks.length===req.cues.length && picks.every(n=>n===0||n===1)
    && (req.op==='recap' && picks.length>2 ? Number.isInteger(moment) && moment>=2 && moment<picks.length : moment===-1);
}
export const simulated=(req:Request):Choice=>({ picks:req.cues.map(()=>0), moment:req.op==='recap'&&req.cues.length>2?2:-1 });
