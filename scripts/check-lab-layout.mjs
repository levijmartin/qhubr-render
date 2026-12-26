// Optional browser regression: PLAYWRIGHT_MODULE points to playwright-core/index.mjs.
// BROWSER_EXECUTABLE points to a local Chromium browser. No packages are downloaded.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { build } from './build.mjs';
import { createServer } from './serve.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright-core');
await build();
const server=createServer();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
 browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
 for(const [width,height] of [[1440,900],[1366,768],[1024,768],[390,844],[390,667]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.address().port+'/#lab');
  await page.locator('#tabs button').last().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const check=()=>page.evaluate(()=>{
   const nav=document.querySelector('#bar').getBoundingClientRect();
   return [...document.querySelectorAll('#tabs button')].map(b=>{
    const r=b.getBoundingClientRect();return {name:b.textContent,visible:r.top>=0&&r.bottom+5<=nav.top&&r.left>=0&&r.right<=innerWidth};
   });
  });
  let tabs=await check();assert.equal(tabs.length,5);assert.ok(tabs.every(t=>t.visible),JSON.stringify({width,height,tabs}));
  // Enter from the preceding focusable logo, then use genuine keyboard Tab presses.
  await page.locator('.logo').focus();
  for(let i=0;i<5;i++){
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(index=>document.activeElement===document.querySelectorAll('#tabs button')[index],i),true);
  }
  // Deliberately scroll controls behind the fixed bar, then focus each again.
  for(let i=0;i<5;i++){
   await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
   await page.locator('#tabs button').nth(i).focus();
   const visible=await page.evaluate(()=>{const r=document.activeElement.getBoundingClientRect();return r.top>=0&&r.bottom+5<=document.querySelector('#bar').getBoundingClientRect().top;});
   assert.ok(visible,'Focused tab obscured at '+width+'x'+height);
  }
  console.log(width+'x'+height+': all five tabs visible; keyboard and scrolled focus clear bottom nav');
  await page.close();
 }
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
