import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
for(const agent of [chromium,webkit]){
  const b=await agent.launch();
  try{
    const p=await b.newPage({offline:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL('Kazusa-Preview.html').href);
    await p.evaluate(()=>document.fonts.ready);
    assert(await p.evaluate(()=>document.fonts.check('80px Anton')&&document.querySelector('.mark img').naturalWidth>0));
    const urls=await p.evaluate(()=>[...new Set(Array.from(document.querySelectorAll('a[href^="https://"]'),a=>a.href))]);
    const record=JSON.parse(readFileSync('docs/links.json','utf8')).map(row=>row[0]);
    assert.deepEqual(urls.sort(),record.sort());
    await p.click('.latest');
    assert.equal(await p.locator('.book:visible li').count(),8);
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('.book:visible h3').innerText(),'KUROKAMI (Remix $nowD)');
    await p.keyboard.press('Escape');
    await p.click('header [href="#music"]');
    await p.click('[data-pick="3"]');
    assert.equal(await p.locator('.release:visible h3').innerText(),'金の林檎');
    await p.locator('#links').scrollIntoViewIfNeeded();
    await p.click('.credits summary');
    assert.equal(await p.locator('.credits[open] a').count(),3);
    await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    assert.deepEqual(errors,[]);
    console.log(agent.name(),'offline OK',urls.length,'links');
  }finally{await b.close()}
}