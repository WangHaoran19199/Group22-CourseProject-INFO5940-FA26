import express from 'express';
import { validChoice, validRequest } from '../../shared/commentary';
import { mockProvider, type Provider } from './provider';

export function createCommentaryRouter(provider:Provider=mockProvider) {
  const router=express.Router();
  router.post('/',express.json({limit:'2kb'}),async (req,res)=>{
    const data:unknown=req.body;
    if(!validRequest(data)) { res.status(400).json({error:'Invalid race facts.'}); return; }
    const start=Date.now();
    const abort=new AbortController();
    const cancel=()=>abort.abort();
    res.once('close',cancel);
    const timer=setTimeout(cancel,data.op==='highlight'?3000:15000);
    try {
      const choice=await provider.generate(data,abort.signal);
      if(abort.signal.aborted || !validChoice(data,choice)) throw Error();
      res.json({picks:choice.picks,moment:choice.moment,mode:provider.mode});
    } catch {
      if(!res.destroyed) res.status(abort.signal.aborted?504:502).json({error:'Commentary unavailable.'});
    } finally {
      clearTimeout(timer);
      res.off('close',cancel);
      console.info('commentary',data.op,Date.now()-start,res.destroyed?'closed':res.statusCode);
    }
  });
  const invalid:express.ErrorRequestHandler=(err,_req,res,_next)=>{
    res.status(err.type==='entity.too.large'?413:400).json({error:'Invalid request.'});
  };
  router.use(invalid);
  return router;
}
