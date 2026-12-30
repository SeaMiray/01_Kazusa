import {chromium} from 'playwright';
import {mkdir,rename} from 'node:fs/promises';
const browser=await chromium.launch();
const viewport={width:1280,height:800};
try{
 const ctx=await browser.newContext({viewport,locale:'ja-JP',recordVideo:{dir:'.research',size:viewport}});
 const p=await ctx.newPage();
 await p.setContent('<style>html{background:#0b0b0b}</style>');
 const pause=ms=>p.waitForTimeout(ms);
 const select=async(selector,delay)=>{
   await p.locator(selector).click();
   await p.mouse.move(4,4);
   await pause(delay)
 };
 const video=p.video();
 const musicOnly=process.argv.includes('--music');
 await p.goto((process.env.PREVIEW_URL || 'http://127.0.0.1:4321/')+(musicOnly?'#music':''));
 await p.evaluate(()=>document.fonts.ready);
 if(!musicOnly){
   await pause(2450);
   await select('header a[href="#music"]',1400);
 } else await pause(1140);
 const r=await p.locator('.rack').boundingBox();
 const x=r.x+r.width*.9, y=r.y+r.height*.81;
 await p.mouse.move(x,y,{steps:10});
 await pause(320);
 await p.mouse.down();
 await p.mouse.move(x-r.width*.26,y-18,{steps:19});
 await pause(190);
 await p.mouse.move(x-r.width*.455,y-19,{steps:18});
 await pause(650);
 await p.mouse.up();
 await pause(900);
 await select('[data-pick="3"]',1190);
 await select('[data-pick="0"]',1230);
 await select('.case[data-offset="0"]',1590);
 await select('.book:visible [data-related]',1380);
 await select('[data-page="-1"]',1040);
 await select('#close',680);
 if(!musicOnly){
   await select('header [href="#video"]',1700);
   await select('header [href="#profile"]',1400);
 }
 await ctx.close();
 await mkdir('docs/screens',{recursive:true});
 await rename(await video.path(),musicOnly?'docs/screens/album.webm':'docs/screens/motion.webm');
}finally{await browser.close()}