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
      const errors=[],destinations=[];
      // Check the destinations, leaving playback and third-party sessions untouched.
      await ctx.route('**/*',async route=>{
        const url=route.request().url();
        if(!url.startsWith('https://')||url.startsWith(base))return route.continue();
        destinations.push(url);
        await route.fulfill({contentType:'text/html',body:'<title>Destination</title>'});
      });
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
      page.setDefaultTimeout(12000);
      const at=s=>page.locator(s);
      const hit=s=>phone?at(s).tap():at(s).click();
      const wait=ms=>page.waitForTimeout(ms);
      const film=page.video();
      await page.goto(base+'#links');
      await at('.nocturne.seen').waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await wait(record?2640:1350);
      assert(await at('.moon-print img').evaluate(el=>el.naturalWidth===800 && el.offsetWidth>200));
      assert.equal(await at('.refrain').textContent(),'想い。歌い。伝える。');
      const urls=await at('.networks a').evaluateAll(rows=>rows.map(a=>a.href));
      assert.equal(urls.length,4);
      assert.deepEqual(urls,await at('header .social a').evaluateAll(rows=>rows.map(a=>a.href)));
      const rows=at('.networks a');
      const line=rows.first().locator('.string path');
      if(phone&&engine===chromium){
        const session=await ctx.newCDPSession(page);
        const box=await rows.first().boundingBox();
        const start=box.y+box.height*3+25;
        const drag=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:157,y}]:[]});
        await drag('touchStart',start);
        for(let i=1;i<=32;i++)await drag('touchMove',start-box.height*3*i/32);
        await drag('touchEnd');
        await session.detach();
        assert.equal(ctx.pages().length,1);
      }else{
        await rows.first().hover();
        await page.waitForFunction(()=>document.querySelector('.string path').getAttribute('d').includes('Q'));
        for(let i=1;i<4;i++){
          await wait(record?310:70);
          await rows.nth(i).hover();
        }
      }
      await wait(1080);
      assert.equal(await line.getAttribute('d'),'M0 16H600');
      const oldY=await page.evaluate(()=>scrollY);
      await hit('.credits');
      await at('.sources:visible').waitFor();
      assert.equal(await at('.sources a').count(),3);
      assert.equal(await at('.networks').isVisible(),false);
      assert.equal(await at('.credits').getAttribute('aria-expanded'),'true');
      assert(Math.abs(await page.evaluate(()=>scrollY)-oldY)<2);
      await wait(record?1490:340);
      if(record||phone)await hit('.credits');
      else await page.keyboard.press('Escape');
      await at('.networks:visible').waitFor();
      await wait(record?1050:240);
      await hit('.moonrise');
      await page.waitForURL(base+'music/moon/');
      assert.equal(await at('.book:visible h3').textContent(),'荒城の月');
      await wait(record?1300:410);
      await hit('#close');
      await page.waitForURL(base+'#links');
      await wait(record?960:430);
      assert(Math.abs(await page.evaluate(()=>scrollY)-oldY)<2,'lost Links position');
      await hit('.back-top');
      await page.waitForURL(base+'#top');
      await wait(1380);
      assert.equal(await page.evaluate(()=>scrollY),0);
      assert.equal(await at('html.homecoming').count(),0);
      if(!record){
        await page.emulateMedia({reducedMotion:'reduce'});
        if(phone){await hit('#menu');await hit('#mobile a[href="#links"]')}
        else await hit('header a[href="#links"]');
        await page.waitForURL(base+'#links');
        await at('.networks:visible').waitFor();
        for(const row of await rows.all()){
          const opening=ctx.waitForEvent('page');
          if(phone)await row.tap();else await row.click();
          const tab=await opening;
          await tab.waitForLoadState();
          await tab.close();
        }
        assert.deepEqual(destinations,urls);
        assert.equal(await at('#links').evaluate(el=>el.getAnimations({subtree:true}).length),0);
        await hit('.back-top');
        assert.equal(await page.evaluate(()=>scrollY),0);
      }
      assert.deepEqual(errors,[]);
      await ctx.close();
      if(record)await rename(await film.path(),'docs/screens/'+(phone?'phone':'desktop')+'-links.webm');
      console.log(engine.name(),viewport.width,'Links OK');
    }
  }finally{await browser.close()}
}
