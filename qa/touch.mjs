import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,rename} from 'node:fs/promises';

const record=process.argv.includes('--record');
if(record)await mkdir('docs/screens',{recursive:true});
const viewport={width:390,height:844};
const browser=await chromium.launch();
try {
  const context=await browser.newContext({
    viewport,isMobile:true,hasTouch:true,deviceScaleFactor:3,locale:'ja-JP',
    recordVideo:record?{dir:'.research',size:viewport}:undefined
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const video=page.video();
  const cd=await context.newCDPSession(page);
  await page.goto((process.env.PREVIEW_URL||'http://127.0.0.1:4321/')+'#music');
  await page.evaluate(()=>document.fonts.ready);
  const pause=ms=>page.waitForTimeout(ms);
  await pause(900);
  const r=await page.locator('.rack').boundingBox();
  const active=()=>page.locator('[data-pick][aria-pressed=true]').getAttribute('data-pick');
  const send=(type,x,y)=>cd.send('Input.dispatchTouchEvent',{
    type,touchPoints:x==null?[]:[{x:r.x+x*r.width,y:r.y+y*r.height}]
  });
  let u,v;
  const start=async(x,y)=>{
    u=x;v=y;
    await send('touchStart',x,y);
  };
  const drag=async(x,y,steps)=>{
    for(let i=1;i<=steps;i++){
      await send('touchMove',u+(x-u)*i/steps,v+(y-v)*i/steps);
    }
    u=x;v=y;
  };
  const end=async(index,type='touchEnd')=>{
    await send(type);
    await pause(630);
    assert.equal(await active(),String(index));
    assert.equal(await page.locator('.dragging,.curl:visible,dialog[open]').count(),0);
  };
  // Bring the jacket partway back and pause before releasing.
  await start(.91,.84);
  await drag(.54,.73,24);
  await pause(280);
  assert(await page.locator('.curl').isVisible());
  await drag(.79,.79,15);
  await pause(220);
  await end(0);
  // A deliberate long pull, then a short flick in the other direction.
  await start(.87,.84);
  await drag(.38,.77,30);
  await pause(520);
  await drag(.16,.72,11);
  await end(1);
  await start(.18,.27);
  await drag(.23,.28,3);
  await pause(260);
  await drag(.41,.3,3);
  await end(0);
  if(!record){
    // A decisive reversal while still past the normal threshold.
    await start(.9,.5);
    await drag(.35,.5,16);
    await pause(160);
    await drag(.63,.5,3);
    await end(0);
    await start(.85,.18);
    await drag(.4,.28,9);
    await end(0,'touchCancel');
    const scroll=await page.evaluate(()=>scrollY);
    await start(.5,.78);
    await drag(.48,.22,12);
    await end(0);
    assert(await page.evaluate(()=>scrollY)>scroll+30,'vertical scroll');
  }
  assert.deepEqual(errors,[]);
  await context.close();
  if(record)await rename(await video.path(),'docs/screens/phone-swipe.webm');
  console.log('Mobile touch OK',record?'(recorded)':'');
} finally {await browser.close()}
