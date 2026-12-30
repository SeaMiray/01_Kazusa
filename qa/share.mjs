import {chromium} from 'playwright';
const browser = await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'});
  await page.goto(process.env.PREVIEW_URL || 'http://127.0.0.1:4321/');
  await page.addStyleTag({content:'header,.hero-bottom{display:none} .scene figcaption{display:none}'});
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:'public/og.jpg',quality:94});
} finally {await browser.close()}
