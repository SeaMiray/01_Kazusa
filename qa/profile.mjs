import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,rename} from 'node:fs/promises';

const base=process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
const record=process.argv.includes('--record');
if(record)await mkdir('docs/screens',{recursive:true});
for(const engine of record?[chromium]:[chromium,webkit]){
  const browser=await engine.launch();
  try{
    for(const phone of [true,false]){
      const viewport=phone?{width:390,height:844}:{width:1366,height:768};
      const ctx=await browser.newContext({viewport,locale:'ja-JP',hasTouch:phone,isMobile:phone,
        deviceScaleFactor:phone?2:1,recordVideo:record?{dir:'.research',size:viewport}:undefined});
      const page=await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
      const film=page.video();
      const at=s=>page.locator(s);
      const view=at('.viewfinder');
      const photo=at('.print[aria-hidden="false"]');
      const active=()=>photo.getAttribute('data-photo');
      const wait=ms=>page.waitForTimeout(ms);
      await page.goto(base+'#profile');
      await at('#profile figure.seen').waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await wait(record?1600:350);
      assert.equal(await active(),'kurokami');
      assert.equal(await at('#profile blockquote').getAttribute('cite'),await at('#profile article a').getAttribute('href'));
      const {x,y,width}=await view.boundingBox();
      const touch=phone && engine===chromium?await ctx.newCDPSession(page):null;
      const point=f=>({x:x+width*f,y:y+width*.54});
      const move=f=>page.mouse.move(point(f).x,point(f).y);
      async function pointer(type,f){
        if(touch)return touch.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[point(f)]});
        if(type==='End')return page.mouse.up();
        await move(f);
        if(type==='Start')await page.mouse.down();
      }
      const swipe=async()=>{
        await pointer('Start',.82);
        for(let i=1;i<=23;i++){
          await pointer('Move',.82-.63*i/23);
          if(i===12){
            assert.equal(await at('.print:visible').count(),2);
            await wait(85);
          }
        }
        await pointer('End');
        await wait(record?1100:800);
      };
      await pointer('Start',.51);
      await wait(1280);
      assert(await view.evaluate(el=>el.classList.contains('holding')));
      assert.equal(await photo.locator('img').evaluate(img=>getComputedStyle(img).filter),'none');
      await pointer('End');
      await wait(record?880:230);
      assert.equal(await active(),'kurokami','hold must not advance');
      await swipe();
      assert.equal(await active(),'tram');
      await swipe();
      assert.equal(await active(),'remix');
      const before=await page.evaluate(()=>scrollY);
      const caption=at('.print-label:visible button');
      await caption.click();
      await at('dialog[open] .book:visible').waitFor();
      assert.equal(await at('.book:visible h3').textContent(),'KUROKAMI (Remix $nowD)');
      await wait(record?1300:450);
      await at('#close').click();
      await page.waitForURL(base+'#profile');
      await wait(record?760:430);
      assert(Math.abs(before-await page.evaluate(()=>scrollY))<2,'lost profile position');
      assert.equal(await active(),'remix');
      if(record){
        if(phone)await at('#profile article').evaluate(el=>window.scrollBy({top:el.getBoundingClientRect().top-175,behavior:'smooth'}));
        await wait(1450);
      }else{
        await view.focus();
        await page.keyboard.down('Space');
        await wait(410);
        await page.keyboard.up('Space');
        assert.equal(await active(),'remix');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.keyboard.press('ArrowRight');
        assert.equal(await active(),'kurokami');
        await at('[data-wind="-1"]').click();
        assert.equal(await active(),'remix');
        await at('[data-wind="1"]').click();
        if(phone)await view.tap();else await view.click();
        assert.equal(await active(),'tram');
        assert.equal(await view.evaluate(el=>el.getAnimations({subtree:true}).length),0);
        await at('[data-wind="-1"]').click();
        await caption.click();
        await page.waitForURL(base+'music/kurokami/');
        await page.goBack();
        await at('dialog[open]').waitFor({state:'hidden'});
        assert.equal(await active(),'kurokami');
      }
      assert.deepEqual(errors,[]);
      await ctx.close();
      if(record)await rename(await film.path(),'docs/screens/'+(phone?'phone':'desktop')+'-profile.webm');
      console.log(engine.name(),viewport.width,'Profile OK');
    }
  }finally{await browser.close()}
}
