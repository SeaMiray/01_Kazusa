import {chromium,webkit} from 'playwright';
import {mkdir,rename} from 'node:fs/promises';
import assert from 'node:assert/strict';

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
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
      page.setDefaultTimeout(12000);
      const at=s=>page.locator(s);
      const wait=ms=>page.waitForTimeout(ms);
      const film=page.video();
      await page.goto(base);
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await at('h1').textContent(),'Kazusa');
      assert.equal(await at('audio,video,iframe').count(),0);
      const frame=at('.scene .frame');
      const offset=()=>frame.evaluate(el=>parseFloat(el.style.getPropertyValue('--offset'))||0);
      const inLight=()=>at('#top').evaluate(el=>el.classList.contains('directing'));
      const box=await frame.boundingBox();
      const session=phone&&engine===chromium?await ctx.newCDPSession(page):null;
      async function input(type,f=.45,h=.47){
        const x=box.x+box.width*f,y=box.y+box.height*h;
        if(session)return session.send('Input.dispatchTouchEvent',{
          type:'touch'+type,touchPoints:['End','Cancel'].includes(type)?[]:[{x,y}]
        });
        if(type==='End')return page.mouse.up();
        await page.mouse.move(x,y);
        if(type==='Start')await page.mouse.down();
      }
      await wait(record?2980:2220);
      const rest=await frame.evaluate(el=>el.getBoundingClientRect().top);
      await input('Start',.24);
      await wait(record?680:320);
      assert(await inLight());
      const left=await offset();
      assert(left<0);
      for(let i=1;i<=34;i++){
        await input('Move',.24+.52*i/34);
        if(record)await wait(13);
      }
      assert(await offset()>0);
      await wait(record?510:150);
      await input('End');
      await wait(1480);
      assert(!(await inLight()));
      assert.equal(await offset(),0);
      assert.equal(await page.evaluate(()=>scrollY),0);
      assert.equal((await frame.boundingBox()).y,rest);
      assert.equal(await at('dialog[open]').count(),0);
      if(record){
        await page.evaluate(()=>document.getElementById('music').scrollIntoView({behavior:'smooth'}));
        await wait(1680);
      }else{
        if(session){
          await input('Start');
          await input('Cancel');
          await wait(100);
          assert(!(await inLight()));
          await input('Start',.5,.82);
          for(let i=1;i<=16;i++)await input('Move',.5,.82-.47*i/16);
          await input('End');
          await wait(550);
          assert(await page.evaluate(()=>scrollY)>85,'blocked vertical scroll');
          assert(!(await inLight()));
        }
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.goto(base+'#top');
        await page.waitForFunction(()=>scrollY<2);
        await input('Start',.23);
        await input('Move',.67);
        assert(!(await inLight()));
        await input('End');
        assert.equal(await at('#top').evaluate(el=>el.getAnimations({subtree:true}).length),0);
        await at('.latest').click();
        await at('dialog[open]').waitFor();
        assert.equal(await at('.book:visible h3').textContent(),'Tightrope');
        await at('#close').click();
        await page.waitForURL(base+'#top');
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.goto(base+'#links');
        await page.reload();
        await at('#top.still').waitFor({state:'attached'});
        assert.equal(await at('#top').evaluate(el=>el.getAnimations({subtree:true}).length),0);
      }
      assert.deepEqual(errors,[]);
      await ctx.close();
      if(record)await rename(await film.path(),'docs/screens/'+(phone?'phone':'desktop')+'-opening.webm');
      console.log(engine.name(),viewport.width,'Opening OK');
    }
  }finally{await browser.close()}
}
