import {chromium, webkit} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
const safari = process.argv.includes('--webkit');
const browser = await (safari ? webkit : chromium).launch();
const errors = [];
const report = [];
const folder = 'docs/screens/';
await mkdir(folder,{recursive:true});

async function run(width,height,label) {
  const mobile = width <= 740;
  const record = label && !safari;
  const context = await browser.newContext({
    viewport:{width,height}, isMobile:mobile, hasTouch:width<=800,
    reducedMotion:label?'no-preference':'reduce',locale:'ja-JP'
  });
  const p = await context.newPage();
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
  const at = s=>p.locator(s);
  const click = s=>at(s).click();
  const settle = async (ms=850)=>p.waitForTimeout(label?ms:50);
  async function shot(name,fullPage=false) {
    if (!record) return;
    await p.mouse.move(0,0);
    await p.screenshot({path:folder+label+'-'+name+'.jpg',quality:92,fullPage});
  }
  const audit = async name=>{
    if (!record || label==='tablet') return;
    const {violations} = await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    for (const v of violations) errors.push([label,name,v.id,v.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])]);
  };
  const current = () => at('.release:visible h3').innerText();
  await p.goto(base);
  await p.evaluate(()=>document.fonts.ready);
  await settle(1450);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.equal(await p.locator('video,audio,iframe').count(),0);
  await shot('top');
  await audit('top');
  assert.equal(await at('h1').textContent(),'Kazusa');
  await click('.latest');
  assert.equal(await at('.book:visible li').count(),8);
  await p.keyboard.press('Escape');
  if (mobile) {
    await click('#menu');
    await click('#mobile a[href="#music"]');
    await at('#mobile').waitFor({state:'hidden'});
  } else await click('header a[href="#music"]');
  await settle(1350);
  assert(Math.abs((await at('#music').boundingBox()).y-(mobile?60:66))<4);
  const actions = await at('.actions:visible').boundingBox();
  report.push([width,height,'buttons end',Math.ceil(actions.y+actions.height)]);
  await shot('music');
  const picks=at('[data-pick]');
  assert.equal(await picks.count(),6);
  const urls=new Set();
  for(let i=0;i<6;i++){
    const pick=picks.nth(i);
    await pick.click();
    assert.equal(await at('[data-pick][aria-pressed=true]').count(),1);
    assert.equal(await pick.getAttribute('aria-pressed'),'true');
    assert.equal(await current(),await pick.getAttribute('title'));
    assert.equal(await at('.case[data-offset="0"] img').getAttribute('src'),await pick.locator('img').getAttribute('src'));
    assert((await at('.release:visible .note').innerText()).length>10);
    for(const href of await at('.release:visible .streams a').evaluateAll(links=>links.map(a=>a.href))) urls.add(href);
  }
  assert.equal(urls.size,18);
  await p.keyboard.press('ArrowRight');
  assert.equal(await current(),'Tightrope');
  await settle();
  await click('.case[data-offset="0"]');
  await settle();
  await shot('book');
  await audit('book');
  await click('.book:visible [data-related]');
  assert.equal(await at('.book:visible h3').innerText(),'金の林檎');
  await p.keyboard.press('ArrowRight');
  assert.equal(await at('.book:visible h3').innerText(),'Gerbela');
  await click('#close');
  assert.equal(await current(),'Gerbela');
  await click('[data-mode="list"]');
  assert.equal(await at('.row').count(),6);
  await at('.row').nth(0).click();
  await click('#close');
  await click('[data-mode="deck"]');
  await settle();
  assert(Math.abs((await at('#music').boundingBox()).y-(mobile?60:66))<4, 'Music scroll position changed at '+width);
  assert.equal(await current(),'Tightrope');
  await p.evaluate(()=>{for(let i=0;i<19;i++)document.querySelector('[data-step="1"]').click()});
  assert.equal(await current(),'KUROKAMI (Remix $nowD)');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await current(),'Tightrope');
  await settle();
  const box=await at('.rack').boundingBox();
  const x=box.x+box.width/2, y=box.y+box.height/2;
  if(mobile && !safari) {
    const cd=await context.newCDPSession(p);
    const event=(type,dx)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x-dx,y}]});
    await event('touchStart',0);
    for (let i=10;i<=110;i+=10) await event('touchMove',i);
    await event('touchEnd');
    // The browser can deliver touchend a frame later when several viewports are rendering.
    await at('.release:not([hidden]) h3').filter({hasText:'KUROKAMI (Remix $nowD)'}).waitFor();
  } else {
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-116,y,{steps:12});await p.mouse.up();
  }
  assert.equal(await current(),'KUROKAMI (Remix $nowD)');
  assert.equal(await at('dialog').isVisible(),false);
  await click('[data-step="-1"]');
  await settle();
  for(const section of ['video','profile','links']) {
    await at('#'+section).evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await settle(section==='video'?2250:section==='links'?2650:1450);
    await shot(section);
  }
  await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await settle();
  assert(await p.evaluate(()=>[...document.images].every(img=>img.naturalWidth>0)));
  await shot('page',true);
  await context.close();
}
try {
  const sizes=[[1440,900,'desktop'],[390,844,'phone'],[768,1024,'tablet'],[320,568],[375,667],[1280,720],[1920,1080]];
  for(let i=0;i<sizes.length;i+=3) await Promise.all(sizes.slice(i,i+3).map(a=>run(...a)));
  console.log(report);
  console.log(JSON.stringify(errors,null,2));
  assert.equal(errors.length,0);
} finally {
  await browser.close();
}
