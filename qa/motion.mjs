import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

await mkdir('docs/screens',{recursive:true});
const base=process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
    for(const [width,height] of [[1280,800],[390,844]]){
      const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
      p.setDefaultTimeout(4500);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(base);
      await p.evaluate(()=>document.fonts.ready);
      const entrance=await p.evaluate(()=>document.querySelector('.identity').getAnimations({subtree:true}).length);
      assert(entrance>=4,'missing word entrance');
      await p.locator('#music').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
      const rack=await p.locator('.rack').boundingBox();
      const x=rack.x+rack.width*.5,y=rack.y+rack.height*.5;
      const active=()=>p.locator('[data-pick][aria-pressed=true]').getAttribute('data-pick');
      // Pull it slightly, hold, and return to the same jacket.
      await p.mouse.move(x,y);
      await p.mouse.down();
      await p.mouse.move(x-25,y,{steps:5});
      assert.equal(await p.locator('.rack').getAttribute('data-under'),'1');
      await p.waitForTimeout(180);
      await p.mouse.up();
      assert.equal(await active(),'0');
      assert.equal(await p.locator('dialog').isVisible(),false);
      await p.waitForTimeout(380);
      assert.equal(await p.locator('.curl').isVisible(),false);
      // Pull from the bottom corner, interrupt with a reversal and wrap to the last cover.
      await p.mouse.move(x+rack.width*.35,y+rack.height*.33);
      await p.mouse.down();
      await p.mouse.move(x-rack.width*.10,y+rack.height*.29,{steps:12});
      await p.waitForTimeout(230);
      assert.equal(await p.locator('.rack').getAttribute('data-under'),'1');
      assert(await p.locator('.curl').isVisible());
      if(engine===chromium)await p.screenshot({path:'docs/screens/'+(width===390?'phone':'desktop')+'-curl.jpg',quality:94});
      await p.mouse.move(x+rack.width*.35+76,y,{steps:9});
      assert.equal(await p.locator('.rack').getAttribute('data-under'),'-1');
      await p.mouse.up();
      await p.waitForTimeout(820);
      assert.equal(await active(),'5');
      assert.equal(await p.locator('.curl').isVisible(),false);
      assert.equal(await p.locator('dialog').isVisible(),false);
      // Reverse direction mid-transition, then open album details.
      await p.evaluate(()=>{
        for (const i of [1,4,0,5,0]) document.querySelector('[data-pick="'+i+'"]').click();
        document.querySelector('.case[data-offset="0"]').click();
      });
      assert.equal(await p.locator('dialog[open] .flying-cover').count(),1);
      const closeY=(await p.locator('#close').boundingBox()).y;
      await p.keyboard.press('ArrowRight');
      assert(Math.abs((await p.locator('#close').boundingBox()).y-closeY)<2);
      if(width>740)assert.equal(await p.locator('.leaf').count(),1);
      assert.equal(await active(),'1');
      assert.equal(await p.locator('.flying-cover').count(),0);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(650);
      assert.equal(await p.locator('.case:visible').count(),1);
      assert.equal(await p.locator('.dragging,.leaf').count(),0);
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.click('[data-step="-1"]');
      await p.click('.case[data-offset="0"]');
      assert.equal(await p.locator('.flying-cover').count(),0);
      assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length),0);
      assert.deepEqual(errors,[]);
      await p.close();
      console.log(engine.name(),width,'OK');
    }
  } finally {await browser.close()}
}
