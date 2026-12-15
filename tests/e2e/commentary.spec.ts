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
