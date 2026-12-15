import { expect, test, type Page } from '@playwright/test';
import type { Session } from '../../src/browser/session/session';
import type { MockCommentary, Scenario } from '../../src/browser/session/commentary-mock';
import type { ScreenState } from '../../src/browser/session/ports';
import type { MockPetApi } from '../../src/browser/client/pet-api';
import type { FinishRecord, RaceUpdate } from '../../src/browser/engine/types';

type Driver = {
  session:Session;
  commentary:MockCommentary;
  api:MockPetApi;
  updates:RaceUpdate[];
  records:FinishRecord[];
  scenario:Scenario;
  starts:number;
  listeners:number;
};
declare global { interface Window { driver:Driver } }
test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}});
test.setTimeout(60000);

async function open(page:Page, scenario:Scenario = {}) {
  await page.clock.install();
  // Instrument only the local Vite test page. Production has no probe or seed override.
  await page.route(/\/session\/session\.ts(?:\?.*)?$/, async route=>{
    const response=await route.fetch();
    const body=await response.text();
    await route.fulfill({ response, body: body + `
      const originalSubscribe = Session.prototype.subscribe;
      Session.prototype.subscribe = function (fn) {
        const commentary = this.deps.commentary;
        const driver = window.driver = {session:this, commentary, api:this.deps.pet.api,
          scenario:commentary.scenario, updates:[], records:[], starts:0, listeners:0};
        Object.assign(commentary.scenario, ${JSON.stringify(scenario)});
        this.deps.newSeed=()=>++driver.starts;
        const observe = commentary.observe.bind(commentary);
        commentary.observe = u => {driver.updates.push(u); observe(u)};
        const finish = commentary.finish.bind(commentary);
        commentary.finish = r => {driver.records.push(r); return finish(r)};
        return originalSubscribe.call(this,fn);
      }
    ` });
  });
  await page.goto('/');
  await expect(page.getByTestId('start-create')).toBeVisible();
  await page.waitForFunction(()=>!!window.driver);
}
const phase = (page:Page, value:ScreenState['phase']) =>
  expect(page.getByTestId('race')).toHaveAttribute('data-phase',value);
async function example(page:Page) {
  await page.getByTestId('example-example-dog').click();
  await page.getByTestId('confirm').click();
  await expect(page.getByTestId('start-race')).toBeVisible();
}
async function go(page:Page, replay=false) {
  await page.getByTestId(replay?'replay':'start-race').click();
  await phase(page,'countdown');
  await page.clock.fastForward(3050);
  await phase(page,'racing');
}
async function finish(page:Page) {
  await page.clock.fastForward(40000);
  await phase(page,'results');
  const rows=page.getByTestId('finish-row');
  await expect(rows).toHaveCount(3);
  const order=await page.evaluate(()=>window.driver.records.at(-1)!.ranking.map(r=>r.name));
  expect(await rows.locator('strong').allTextContents()).toEqual(order);
}
test('Biscuit queues one cheer during snack, then chases before boosting',async ({page})=>{
  await open(page,{recapMs:10000});
  await example(page);
  await go(page);
  await page.clock.fastForward(9310);
  await expect(page.getByTestId('effect-you')).toHaveText('Snack break');
  const cheer=page.getByTestId('cheer');
  await cheer.press('Space');
  await expect(cheer).toHaveAttribute('data-state','queued');
  await cheer.evaluate(el=>{for(let i=0;i<5;i++) el.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
  await page.clock.fastForward(1400);
  await expect(page.getByTestId('effect-you')).toHaveText('Chasing!');
  await page.clock.fastForward(2000);
  await expect(cheer).toHaveAttribute('data-state','active');
  await finish(page);
  await expect(page.getByTestId('caption')).toContainText('Preparing recap');
  const facts=await page.evaluate(()=>{
    const {updates,records}=window.driver;
    return {events:updates.flatMap(u=>u.events),log:records[0]!.events};
  });
  expect(facts.events).toEqual(facts.log);
  expect(facts.log.filter(e=>e.kind==='cheer-accepted')).toHaveLength(1);
  expect(facts.log.filter(e=>e.kind==='boost-start')).toHaveLength(1);
});
test('fresh drawing reaches the finish with its original art, without cheering',async ({page})=>{
  await page.setViewportSize({width:1366,height:768});
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page,{noVoice:true});
  const get=(id:string)=>page.getByTestId(id);
  await get('start-create').click();
  const pad=get('drawing-canvas');
  await pad.scrollIntoViewIfNeeded();
  const box=(await pad.boundingBox())!;
  await page.mouse.move(box.x+80,box.y+150);
  await page.mouse.down();
  for(const [x,y] of [[105,100],[150,160],[215,110],[230,210],[80,150]] as const)
    await page.mouse.move(box.x+x,box.y+y,{steps:6});
  await page.mouse.up();
  await get('next-draw').click();
  await get('text-input').fill('A green puppy with four legs');
  await get('next-describe').click();
  await get('submit').click();
  await get('confirm').click();
  await expect(get('sprite-origin')).toContainText('drawing');
  const art=await get('confirmed-sprite').getAttribute('src');
  await go(page);
  expect(await page.evaluate(()=>window.driver.session.read().roster!.art.you!.url)).toBe(art);
  await get('sound').click();
  await expect(get('caption')).toContainText('Voice unavailable');
  await expect(get('race-canvas')).toBeInViewport({ratio:1});
  await finish(page);
  await expect(get('finish-cheer')).toHaveText('Cheer unused');
  await expect(page.locator('.my-place img')).toHaveAttribute('src',art!);
});
test('five cycles produce ten independent finishes without reload',async ({page})=>{
  test.setTimeout(120000);
  await open(page,{recapMs:9000,highlightMs:8500});
  await example(page);
  await page.getByTestId('sound').click();
  const original=await page.getByTestId('confirmed-sprite').getAttribute('src');
  for(let i=0;i<10;i++) {
    await go(page,i>0);
    const fresh=await page.evaluate(()=>{
      const s=window.driver.session.read();
      return {seed:s.roster!.setup.seed,art:s.confirmed!.sprite.imageDataUrl,sound:s.commentary.sound,
        cheer:s.update!.snapshot.cheer, stale:s.commentary.captions.some(c=>c.raceId!==s.roster!.setup.raceId),
        first:window.driver.updates.find(u=>u.snapshot.raceId===s.roster!.setup.raceId)?.events,
        listeners:(window.driver.session as unknown as {listeners:Set<unknown>}).listeners.size};
    });
    expect(fresh).toEqual({seed:i+1,art:original,sound:false,cheer:'available',stale:false,first:[],listeners:1});
    if(i%2===0) await page.getByTestId('cheer').click();
    await finish(page);
    await expect(page.getByTestId('finish-cheer')).toHaveText(i%2===0?'Cheer boost used':'Cheer unused');
  }
  const counts=await page.evaluate(()=>({calls:window.driver.api.calls,ids:new Set(window.driver.records.map(r=>r.raceId)).size,
    finishes:window.driver.records.length}));
  expect(counts).toEqual({calls:{interpret:0,transcribe:0,generateSprite:0},ids:10,finishes:10});
});
test('inactive inputs, stale activations and Forward cannot revive a round',async ({page})=>{
  await open(page);
  await example(page);
  const original=await page.evaluate(()=>window.driver.session.read().activation);
  for(const step of ['preparing','countdown','racing','results'] as const) {
    await page.evaluate(phase=>{window.driver.scenario.prepareMs=phase==='preparing'?6000:100;},step);
    if(step==='preparing'||step==='countdown') await page.getByTestId('start-race').click();
    else await go(page);
    if(step==='results') await finish(page);
    await phase(page,step);
    await expect(page.getByTestId('start-over')).toBeDisabled();
    await page.getByTestId('start-over').dispatchEvent('click');
    await page.getByTestId('drawing-canvas').dispatchEvent('pointerdown',{pointerId:1});
    await page.getByTestId('text-input').dispatchEvent('keydown',{key:'Enter'});
    await phase(page,step);
    await page.goBack();
    await expect(page.getByTestId('start-race')).toBeVisible();
    await page.evaluate(activation=>window.driver.session.dispatch({kind:'editor',activation,token:Symbol(),
      action:{kind:'example',id:'example-cat'}}),original);
    await page.goForward();
    await expect(page.getByTestId('ready-name')).toContainText('Biscuit');
    await page.evaluate(()=>{location.hash='race';});
    await expect(page).toHaveURL(/#ready$/);
  }
});
test('a five-second hidden period catches up and can end in Results',async ({page})=>{
  await open(page);
  await example(page);
  await go(page);
  await page.clock.fastForward(27000);
  const visibility=(hidden:boolean)=>page.evaluate(value=>{
    Object.defineProperty(document,'hidden',{configurable:true,value});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await visibility(true);
  await page.clock.fastForward(5000);
  await visibility(false);
  await phase(page,'results');
  expect(await page.evaluate(()=>window.driver.records.length)).toBe(1);
  await expect(page.getByTestId('caption')).not.toContainText('leads');
});
for(const operation of ['prepareLines','recap'] as const) {
  test('restart clears hidden state after '+operation,async ({page})=>{
    await open(page,{fail:operation});
    await example(page);
    if(operation==='recap') {
      await go(page); await finish(page); await page.clock.fastForward(2000);
      await expect(page.getByTestId('replay')).toBeEnabled();
    } else await page.getByTestId('start-race').click();
    await expect(page.getByRole('alert')).toContainText('failed');
    const old=await page.evaluateHandle(()=>window.driver);
    await page.getByTestId('restart').click();
    await expect(page.getByTestId('start-create')).toBeVisible();
    expect(await old.evaluate(d=>[d.session.read().draft,d.session.read().phase,d.commentary.read().raceId])).toEqual([null,'closed',null]);
    expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length,history.state])).toEqual([0,0,null]);
    await expect(page.getByTestId('text-input')).toHaveValue('');
    await expect(page.getByTestId('confirmed-sprite')).toHaveCount(0);
    await example(page);
  });
}
for (const operation of ['interpret','generateSprite','transcribe'] as const) {
  test('creation failure identifies '+operation+' and permits a fresh example',async ({page})=>{
    await open(page);
    await page.evaluate(op=>{
      window.driver.api[op]=async()=>({ok:false,error:{operation:op,category:'provider',message:'Transcription failed.'}});
    },operation);
    const get=(id:string)=>page.getByTestId(id);
    await get('start-create').click();
    await get('next-draw').click();
    if(operation==='transcribe') {
      await get('record').click();
      await expect(get('record')).toContainText(/stop/i);
      await page.waitForTimeout(500);
      await get('record').click();
    } else {
      await get('text-input').fill('A blue dog with four legs');
      await get('next-describe').click();
      await get('submit').click();
      if(operation==='generateSprite') await get('confirm').click();
    }
    await expect(page.getByRole('alert')).toContainText(/interpret|image|transcri/i);
    await get('restart-creation').click();
    await example(page);
    await expect(get('ready-name')).toContainText('Biscuit');
  });
}

test('a pending confirmation cannot overwrite a new session even if transport ignores abort',async ({page})=>{
  await open(page);
  const get=(id:string)=>page.getByTestId(id);
  await get('start-create').click();
  await get('next-draw').click();
  await get('text-input').fill('An old cat with four legs');
  await get('next-describe').click();
  await get('submit').click();
  const release = await page.evaluateHandle(()=>{
    const api=window.driver.api;
    const original=api.generateSprite.bind(api);
    let complete!:()=>void;
    const barrier = new Promise<void>(resolve=>{complete=resolve;});
    api.generateSprite=async appearance=>{
      await barrier;
      return original(appearance);
    };
    return complete;
  });
  await get('confirm').click();
  await expect(get('confirm')).toBeDisabled();
  await page.evaluate(()=>window.driver.session.dispatch({kind:'restart'}));
  await example(page);
  await release.evaluate(done=>done());
  await page.clock.fastForward(500);
  await expect(get('ready-name')).toContainText('Biscuit');
  await expect(get('sprite-origin')).toContainText('example');
  await go(page);
  await finish(page);
});

test('late request and playback completion cannot replace the next recap',async ({page})=>{
  await open(page,{recapMs:14000});
  await example(page);
  await go(page);
  await finish(page);
  const first=await page.evaluate(()=>window.driver.records[0]!.raceId);
  await go(page,true);
  await page.clock.fastForward(15000);
  await expect(page.getByTestId('race')).toHaveAttribute('data-phase','racing');
  expect(await page.evaluate(old=>window.driver.session.read().commentary.captions.every(c=>c.raceId!==old),first)).toBe(true);
  await finish(page);
  const hidden=async(value:boolean)=>page.evaluate(v=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:v});
    document.dispatchEvent(new Event('visibilitychange'));
  },value);
  await hidden(true);
  await page.clock.fastForward(14100);
  await hidden(false);
  await expect(page.getByTestId('caption')).toContainText('takes first');
  expect(await page.evaluate(()=>window.driver.session.read().commentary.voice)).not.toBe('playing');
});
