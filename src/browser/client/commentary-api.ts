import { simulated, validChoice, validRequest, type Reply, type Request } from '../../shared/commentary';
import type { Scenario } from '../session/commentary-mock';

export type Transport=(req:Request,signal:AbortSignal)=>Promise<Reply>;
export const httpCommentary:Transport=async(req,signal)=>{
  if(!validRequest(req)) throw Error();
  const res=await fetch('/api/commentary',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req),signal});
  if(!res.ok) throw Error();
  const {mode,...choice}=await res.json();
  if((mode!=='mock'&&mode!=='live')||!validChoice(req,choice)) throw Error();
  return {...choice,mode};
};
export function offline(s:Scenario):Transport {
  return (req,signal)=>new Promise((resolve,reject)=>{
    if(signal.aborted||!validRequest(req)) return reject(Error());
    const ms={prepare:s.prepareMs??450,highlight:s.highlightMs??200,recap:s.recapMs??750}[req.op];
    const cancel=()=>{clearTimeout(timer);reject(Error());};
    const timer=setTimeout(()=>{
      signal.removeEventListener('abort',cancel);
      if(s.fail===(req.op==='prepare'?'prepareLines':req.op)) reject(Error());
      else resolve({...simulated(req),mode:'mock'});
    },ms);
    signal.addEventListener('abort',cancel,{once:true});
  });
}
