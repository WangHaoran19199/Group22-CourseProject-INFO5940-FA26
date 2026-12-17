import {test,expect} from '@playwright/test';
for(const [width,height] of [[1280,720],[1366,768]] as const){
  test('commentary, mute, official results and replay at '+width,async({page})=>{
    await page.setViewportSize({width,height});
    await page.clock.install();
    await page.route(/\/session\/session\.ts(?:\?.*)?$/,async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:await response.text()+`
        const subscribe=Session.prototype.subscribe;
        Session.prototype.subscribe=function(listener){
          this.deps.newSeed=()=>2;
          Object.assign(this.deps.commentary.scenario,{highlightMs:2800,recapMs:2500});
          return subscribe.call(this,listener);
        };
      `});
    });
    await page.goto('/');
    const get=(id:string)=>page.getByTestId(id);
    await get('example-example-dog').click();
    await get('confirm').click();
    await get('start-race').click();
    await expect(get('race')).toHaveAttribute('data-phase','countdown');
    await expect(get('caption')).toContainText('Biscuit');
    await get('sound').click();
    await expect(get('sound')).toHaveText('Sound on');
    await page.clock.fastForward(3050);
    await page.clock.fastForward(9310);
    await expect(get('caption')).toContainText('bite');
    await expect(get('caption')).toBeInViewport({ratio:1});
    // Seed 2 passes Hoot at 24.210 s. Hold the provider for 2.8 s.
    await page.clock.fastForward(15000);
    await expect(get('race')).toHaveAttribute('data-phase','racing');
    await get('cheer').click();
    await expect(get('cheer')).not.toHaveAttribute('data-state','available');
    await page.clock.fastForward(40000);
    await expect(get('finish-row')).toHaveCount(3);
    await expect(get('caption')).toContainText('Preparing recap');
    await page.clock.fastForward(2600);
    await expect(get('caption')).toContainText('takes first');
    await expect(get('caption')).toBeInViewport({ratio:1});
    await get('replay').click();
    await expect(get('caption')).toContainText('All eyes');
    await expect(get('sound')).toHaveText('Sound on');
  });
}

for(const [width,height] of [[1280,720],[1366,768]] as const){
  test('queued Cheer after a highlight and habit recap on replay at '+width,async({page})=>{
    await page.setViewportSize({width,height});
    const epoch=new Date('2026-01-01T00:00:00Z');
    await page.clock.install({time:epoch});
    await page.clock.pauseAt(new Date(epoch.getTime()+10000));
    await page.route(/\/session\/session\.ts(?:\?.*)?$/,async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:await response.text()+`
        const subscribe=Session.prototype.subscribe;
        Session.prototype.subscribe=function(listener){
          const seeds=[393,269];
          this.deps.newSeed=()=>seeds.shift();
          return subscribe.call(this,listener);
        };
      `});
    });
    await page.goto('/');
    const get=(id:string)=>page.getByTestId(id);
    const caption=get('caption');
    const visible=async()=>{
      await expect(caption).toBeInViewport({ratio:1});
      expect(await caption.evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight)).toBe(true);
    };
    await get('example-example-dog').click();
    await get('confirm').click();
    await get('start-race').click();
    await page.clock.runFor(500);
    await expect(caption).toContainText('All eyes on Biscuit');
    await page.evaluate(()=>{
      for(const hidden of [true,false]){
        Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
        document.dispatchEvent(new Event('visibilitychange'));
      }
    });
    await expect(caption).toContainText('All eyes on Biscuit');
    await get('sound').click();
    await page.clock.fastForward(3000);
    await expect(get('race')).toHaveAttribute('data-phase','racing');
    await page.clock.fastForward(8900);
    await page.clock.runFor(260);
    await expect(caption).toContainText('Hoot passes Biscuit');
    await get('cheer').click();
    await page.clock.runFor(40);
    await expect(caption).toHaveText('Biscuit stops for a bite! Cheer queued for Biscuit.');
    await visible();
    await page.clock.fastForward(40000);
    await get('replay').click();
    await page.clock.runFor(500);
    await expect(caption).toContainText('All eyes on Biscuit');
    await page.clock.fastForward(3000);
    await page.clock.fastForward(40000);
    await page.clock.runFor(800);
    await expect(get('finish-row').nth(2)).toContainText('Biscuit');
    await expect(caption).toHaveText('Hoot takes first! Biscuit paused for a snack and finished third. No cheer used.');
    await visible();
  });
}
