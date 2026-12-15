import { expect, test } from 'vitest';
import fc from 'fast-check';
import { checkKey, group, review, run, sets } from '../balance/race-balance';

test('incomplete and repeated groups fail before counting',()=>{
  const seen=new Set<string>();
  checkKey(seen,'nap:1');
  expect(()=>checkKey(seen,'nap:1')).toThrow();
  expect(()=>group([1,2,3])).toThrow();
  expect(group([3,2,2,2])).toEqual({better:1,timing:0});
  expect(group([1,2,3,2])).toEqual({better:0,timing:1});
  expect(review(110,55,1100)).toEqual({placement:false,timing:false});
  expect(review(109,54,1100)).toEqual({placement:true,timing:true});
});
test('property: count each group once for each independent question',()=>{
  const place=fc.integer({min:1,max:3});
  fc.assert(fc.property(fc.tuple(place,place,place,place),([base,a,b,c])=>{
    expect(group([base,a,b,c])).toEqual({better:Number(Math.min(a,b,c)<base),timing:Number(a!==b || b!==c)});
  }));
});
test('sample controls stay outside primary race and group denominators',()=>{
  expect(new Set(sets.map(s=>s.join())).size).toBe(11);
  const batch=run(2);
  expect(batch.duration.n).toBe(88);
  expect(batch.totals.groups).toBe(22);
  expect(batch.extra.repeats).toBe(11);
});
