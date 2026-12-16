import { phrases, simulated, validChoice, type Choice, type Request } from '../../shared/commentary';
import { PET_MODELS } from '../pets/openai-provider';

export interface Provider {
  mode:'mock'|'live';
  generate(req:Request, signal:AbortSignal):Promise<Choice>;
}
export const mockProvider:Provider={mode:'mock',generate:async req=>simulated(req)};
export function liveProvider(key:string, model:string=PET_MODELS.text, send:typeof fetch=fetch):Provider {
  return {mode:'live', async generate(req,signal) {
    const response=await send('https://api.openai.com/v1/responses',{
      method:'POST',signal,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({
        model,store:false,
        instructions:'Compose lively concise race commentary. For each cue select one compatible phrase by zero-based index in picks, in order. Vary rhythm. A is the actor and B is the passed racer. The order lists lanes from first to last. For recap choose one moment by cue index from index 2 onward, or -1 if none. Prefer snackPass among passes. If past habits are offered, choose the most informative recorded player action. The game adds the official place locally. For all other operations moment is -1.',
        input:JSON.stringify({...req,options:req.cues.map(c=>phrases[c])}),
        text:{format:{type:'json_schema',name:'race_lines',strict:true,schema:{
          type:'object',additionalProperties:false,required:['picks','moment'],
          properties:{picks:{type:'array',items:{type:'integer',enum:[0,1]}},moment:{type:'integer',enum:[-1,2,3]}}
        }}}
      })
    });
    if(!response.ok) throw Error('Provider failed');
    const data=await response.json() as {output?:{content?:{type:string;text:string}[]}[]};
    const raw=data.output?.flatMap(o=>o.content??[]).find(x=>x.type==='output_text')?.text;
    const value:unknown=JSON.parse(raw??'null');
    if(!validChoice(req,value)) throw Error('Invalid commentary');
    return value;
  }};
}
