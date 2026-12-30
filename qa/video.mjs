import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {mkdir,rename} from 'node:fs/promises';

const base=process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
const record=process.argv.includes('--record');
await mkdir('docs/screens',{recursive:true});
for(const engine of record?[chromium]:[chromium,webkit]){
  const browser=await engine.launch();
  try{
    for(const phone of [true,false]){
      const viewport=phone?{width:390,height:844}:{width:1366,height:768};
      const context=await browser.newContext({viewport,locale:'ja-JP',hasTouch:phone,isMobile:phone,
        deviceScaleFactor:phone?2:1,
        recordVideo:record?{dir:'.research',size:viewport}:undefined});
      const page=await context.newPage();
      page.setDefaultTimeout(9000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
      const video=page.video();
      const pause=ms=>page.waitForTimeout(ms);
      const at=s=>page.locator(s);
      const external=[];
      // Verify the watch URL without loading any external media.
      await context.route('https://www.youtube.com/**',async route=>{
        external.push(route.request().url());
        await route.fulfill({contentType:'text/html',body:'<title>Link test</title>'});
      });
      await page.goto(base+'#video');
      await page.evaluate(()=>document.fonts.ready);
      await at('.screen.seen .glass').waitFor();
      await pause(2160);
      assert.equal(await at('video,iframe,audio').count(),0);
      const screen=await at('.screen').boundingBox();
      const point=t=>({x:screen.x+screen.width*(.12+.75*t),
        y:screen.y+screen.height*((phone?.39:.52)-.13*Math.sin(t*Math.PI))});
      const opacity=()=>at('.glass').evaluate((c,phone)=>{
        const y=phone?.26:.39;
        return c.getContext('2d').getImageData(c.width*.495,c.height*y,1,1).data[3];
      },phone);
      const touch=phone && engine===chromium;
      const session=touch?await context.newCDPSession(page):null;
      const event=(type,t)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:t===null?[]:[point(t)]});
      const start=point(0);
      if(touch)await event('touchStart',0);
      else{
        await page.mouse.move(start.x,start.y);
        await page.mouse.down();
      }
      for(let i=1;i<=36;i++){
        const t=i/36,pt=point(t);
        if(touch)await event('touchMove',t);
        else await page.mouse.move(pt.x,pt.y);
        if(i===18){
          await pause(68);
          assert(await opacity()<120,'brush did not clear the glass');
        }
      }
      if(touch)await event('touchEnd',null);
      else await page.mouse.up();
      await pause(500);
      assert.equal(context.pages().length,1,'drag opened a new tab');
      assert.deepEqual(external,[]);
      const before=await page.evaluate(()=>scrollY);
      await at('.soundtrack').click();
      await at('dialog[open] .book:visible').waitFor();
      assert.equal(await at('.book:visible h3').textContent(),'Tightrope');
      assert.equal(await at('.book:visible li.film-track:nth-child(2) .mv').getAttribute('href'),await at('.screen').getAttribute('href'));
      await pause(1300);
      await at('#close').click();
      await page.waitForURL(base+'#video');
      await pause(1050);
      assert(Math.abs(before-await page.evaluate(()=>scrollY))<2,'did not return to Video');
      assert(await opacity()>240,'glass did not recover');
      if(!record){
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.mouse.move(start.x,start.y);
        await pause(180);
        assert.equal(await opacity(),255);
        assert.equal(await at('.screen').evaluate(el=>el.getAnimations({subtree:true}).length),0);
        const opened=context.waitForEvent('page',{timeout:6000});
        if(phone)await at('.play').tap();
        else {await at('.screen').focus();await page.keyboard.press('Enter')}
        const tab=await opened;
        await tab.waitForLoadState();
        assert.equal(external[0],'https://www.youtube.com/watch?v=LTi3yPTd1B4');
        await tab.close();
      }
      assert.deepEqual(errors,[]);
      await context.close();
      if(record)await rename(await video.path(),'docs/screens/'+(phone?'phone':'desktop')+'-film.webm');
      console.log(engine.name(),viewport.width,'Video OK');
    }
  } finally {await browser.close()}
}
