import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
const sizes=[[320,568],[360,640],[375,667],[390,844],[393,746],[412,915],[430,932],[432,578],[540,720],[568,320],[640,360],[667,375],[740,860],[741,820],[768,578],[768,1024],[820,1180],[844,390],[932,430],[1024,768],[1100,830],[1101,768],[1280,720],[1366,768],[1440,900],[1536,864],[1920,1080],[2560,1080]];
const failures=[];
for(const agent of [chromium,webkit]){
 const b=await agent.launch();
 try{
 const page=await b.newPage({reducedMotion:'reduce',locale:'ja-JP'});
 await page.goto(base);
 await page.evaluate(()=>document.fonts.ready);
 for (const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const problems=await page.evaluate(()=>{
    const errors=[];
    const el=s=>document.querySelector(s);
    const box=s=>el(s).getBoundingClientRect();
    const test=(ok,n)=>{if(!ok)errors.push(n)};
    const gap=(a,b)=>Math.max(box(b).top-box(a).bottom,box(b).left-box(a).right);
    const near=(a,b)=>Math.abs(a-b)<1.1;
    const hasGutter=innerWidth>740;
    test(document.documentElement.scrollWidth<=innerWidth,'x overflow');
    test(el('.identity p').textContent==='想い。歌い。伝える。熊本生まれの表現者','copy');
    test(box('.identity p').height<parseFloat(getComputedStyle(el('.identity p')).lineHeight)+1,'wrap');
    test(gap('.identity p','.feature')>9,'bottom gap');
    test(gap('.identity p','.scene')>4||gap('.scene','.identity p')>6,'copy x photo');
    test(box('.latest').bottom<=innerHeight-14,'album clipped');
    const frame=box('.scene'), name=box('h1');
    test(near(name.left+parseFloat(getComputedStyle(el('h1')).fontSize)*.035,box('.latest').left),'name alignment');
    test(frame.top>=box('header').bottom-10,'photo under menu');
    test(box('.scene figcaption').right<=frame.left-8,'photo caption');
    test(box('.identity p').right<=innerWidth-12,'statement width');
    test(gap('.latest','.listen')>=7,'latest overlap');
    test(near(box('.identity p').left,box('.latest').left),'left');
    test(near(box('.scene').right,box('.hero-bottom').right),'right');
    test(near(box('#profile article').left,box('.networks').left),'footer');
    const moon=box('.moon-print'),night=box('.moonrise');
    test(moon.width>=185 && near(moon.width,moon.height),'night artwork');
    test(box('.refrain').width<=parseFloat(getComputedStyle(el('.refrain')).lineHeight)+1 && box('.refrain').top>=night.top+4,'vertical type');
    test(gap('.refrain','.moon-title')>7,'title clearance');
    test(gap('.end small','.credits')>5 && gap('.credits','.back-top')>5,'footer controls');
    test([...document.querySelectorAll('.networks a')].every(a=>a.offsetHeight>=44 && a.scrollWidth<=a.clientWidth+1),'link size');
    const end=box('.end').top;
    el('.credits').click();
    test(near(end,box('.end').top)&&near(box('.sources').left,box('.networks').left),'credits jump');
    test(el('.sources').scrollWidth<=el('.sources').clientWidth+1,'credit width');
    el('.credits').click();
    test(gap('#profile h2','.profile-heading small')>8,'profile heading');
    test(gap('#profile figure','#profile article')>16,'profile columns');
    test(gap('.print-label','.wind')>=7,'photo controls');
    for (const line of document.querySelectorAll('#profile blockquote span')){
      test(line.offsetHeight<=parseFloat(getComputedStyle(line).lineHeight)+1,'quote wrap');
    }
    test(gap('.film-info h3','.play')>10,'film title clearance');
    test(gap('.screen','.soundtrack')>10,'film credits');
    test(box('.watch').bottom<=box('.screen').bottom-12,'film link');
    test(gap('#video h2','.running-time')>16,'film heading');
    test(gap('.film-credit>div','.soundtrack')>8,'film columns');
    if (hasGutter) test(near(box('.jacket-copy').left,box('#profile article').left),'music column');
    if(innerWidth<=440 && innerHeight>innerWidth){
      const sleeve=box('.rack');
      test(sleeve.width>=innerWidth*.55 && near(sleeve.x+sleeve.width/2,innerWidth/2),'mobile size');
      test(gap('[data-step="-1"]','.rack')>=2 && gap('.rack','[data-step="1"]')>=2,'arrow clearance');
      test(gap('.rack','.thumbnails')>=12,'thumbnail clearance');
      if(innerWidth===390) test(near(sleeve.width,281),'portrait width');
    }
    const buttons=[], heights=[];
    for (const pick of document.querySelectorAll('[data-pick]')){
      pick.click();
      buttons.push(box('.release:not([hidden]) .actions').top);
      heights.push(box('#music').height);
      test(near(box('.case[data-offset="0"]').width,box('.case[data-offset="0"]').height),'cover ratio');
      test(el('.release:not([hidden])').scrollWidth<=el('.release:not([hidden])').clientWidth+1,'actions overflow');
    }
    test(Math.max(...buttons)-Math.min(...buttons)<1,'buttons jump');
    test(Math.max(...heights)-Math.min(...heights)<1,'music shifts');
    el('[data-pick="0"]').click();
    el('.latest').click();
    for(let i=0;i<6;i++){
      test(el('dialog').scrollWidth<=el('dialog').clientWidth+1,'details overflow');
      el('[data-page="1"]').click();
    }
    el('#close').click();
    return [...new Set(errors)];
  });
  if(problems.length)failures.push([agent.name(),width,height,problems]);
 }
 console.log(agent.name(), sizes.length,'sizes');
 }finally{await b.close()}
}
if(failures.length)console.log(failures);
assert.equal(failures.length,0);
