import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {mkdir} from 'node:fs/promises';

await mkdir('docs/screens',{recursive:true});
const base=process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ja-JP'});
    p.setDefaultTimeout(8000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
    // Intercept sharing in this test only. Never send a link to another app.
    await p.addInitScript(()=>{
      Object.defineProperty(navigator,'share',{value:async data=>{window.lastShare=data}});
    });
    await p.goto(base+'#music');
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForSelector('.music-heading.seen');
    const links=await p.locator('.book').evaluateAll(books=>books.map(b=>({
      url:new URL(b.dataset.path,location.href).href,
      title:b.querySelector('h3').textContent,
      cover:b.querySelector('img').src
    })));
    assert.equal(new Set(links.map(r=>r.url)).size,6);
    const at=s=>p.locator(s);
    const modal=at('dialog[open]');
    const active=()=>at('.book:visible h3').textContent();
    await at('.case:visible').tap();
    await p.waitForURL(links[0].url);
    await at('[data-page="1"]').tap();
    await p.waitForURL(links[1].url);
    await at('#share').tap();
    assert.equal(await p.evaluate(()=>window.lastShare.url),links[1].url);
    await p.goBack();
    await modal.waitFor({state:'hidden'});
    assert.equal(p.url(),base+'#music');
    await p.goForward();
    await modal.waitFor();
    assert.equal(await active(),links[1].title);
    await at('#close').tap();
    await p.waitForURL(base+'#music');
    for(const link of links){
      const response=await p.goto(link.url);
      assert.equal(response.status(),200);
      await modal.waitFor();
      assert.equal(await active(),link.title);
      assert.equal(await p.title(),link.title+' — Kazusa');
      // The modal keeps offscreen lazy images outside WebKit's loading range.
      await p.evaluate(()=>Promise.all([...document.images].map(img=>{
        img.loading='eager';
        return img.decode();
      })));
      if(base.startsWith('https:')){
        assert.equal(await at('link[rel="canonical"]').getAttribute('href'),link.url);
        assert.equal(await at('[property="og:image"]').getAttribute('content'),link.cover);
      }
      if(link===links[1] && engine===chromium){
        await p.waitForTimeout(850);
        await p.screenshot({path:'docs/screens/phone-single.jpg',quality:94});
      }
    }
    const head=await at('.book-head').boundingBox();
    const start=head.y+8;
    const pull=async distance=>{
      if(engine===chromium){
        const session=await p.context().newCDPSession(p);
        const event=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:195,y}]:[]});
        await event('touchStart',start);
        for(let i=1;i<=12;i++)await event('touchMove',start+distance*i/12);
        await p.waitForTimeout(140);
        assert((await at('.book-head').boundingBox()).y>head.y+distance-3);
        await event('touchEnd');
        await session.detach();
      }else{
        await p.mouse.move(195,start);
        await p.mouse.down();
        await p.mouse.move(195,start+distance,{steps:12});
        await p.waitForTimeout(140);
        await p.mouse.up();
      }
      await p.waitForTimeout(510);
    };
    await pull(45);
    assert(Math.abs((await at('.book-head').boundingBox()).y-head.y)<1);
    await pull(195);
    assert.equal(await modal.count(),0);
    assert.equal(p.url(),base+'#music');
    assert.equal(await at('.release:visible h3').textContent(),links[5].title);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'6 links, sharing, Back/Forward, pull down OK');
  }finally{await browser.close()}
}
