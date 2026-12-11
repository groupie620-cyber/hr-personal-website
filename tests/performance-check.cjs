const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs/promises');
const base=process.env.TEST_URL||'http://127.0.0.1:5174/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.route('**/*',r=>r.request().url().startsWith(new URL(base).origin)?r.continue():r.abort());
 const page=await context.newPage();
 await page.goto(base+'#/movies',{waitUntil:'networkidle'});
 await page.evaluate(()=>{window.openTimings=[];window.longTasks=[];new PerformanceObserver(list=>window.longTasks.push(...list.getEntries().map(e=>({duration:e.duration,start:e.startTime})))).observe({type:'longtask',buffered:false});});
 for(let i=0;i<15;i++){
  await page.evaluate(()=>{document.addEventListener('click',()=>{const start=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>window.openTimings.push(performance.now()-start)));},{once:true,capture:true});});
  await page.locator('.movie-tile').nth(i).click();
  await page.waitForSelector('.movie-detail');
  await page.locator('.shelf-back').click();
 }
 const timings=await page.evaluate(()=>({open:window.openTimings,longTasks:window.longTasks}));
 await page.goto(base,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>!document.querySelector('.portrait-loading'));
 await page.evaluate(()=>{window.frames=[];let last=performance.now();window.frameCheck=true;const tick=now=>{window.frames.push(now-last);last=now;if(window.frameCheck)requestAnimationFrame(tick);};requestAnimationFrame(tick);});
 const b=await page.locator('.portrait-stage').boundingBox();
 for(let i=0;i<15;i++)await page.mouse.move(b.x+b.width*(i%2?.2:.8),b.y+b.height*(.25+(i%7)*.075),{steps:10});
 await page.waitForTimeout(500);
 const frames=await page.evaluate(()=>{window.frameCheck=false;return window.frames.slice(3);});
 const blank=await context.newPage();await blank.setContent('<body style="margin:0;background:#1046e8"></body>');const baseline=await blank.evaluate(()=>new Promise(resolve=>{const frames=[];let last=performance.now(),start=last;function tick(now){frames.push(now-last);last=now;if(now-start<2000)requestAnimationFrame(tick);else resolve(frames.slice(3));}requestAnimationFrame(tick);}));await blank.close();
 const stats=list=>{const values=list.slice().sort((a,b)=>a-b);return {samples:list.length,meanMs: +(list.reduce((s,v)=>s+v,0)/list.length).toFixed(2),p95Ms:+values[Math.floor(values.length*.95)].toFixed(2),maxMs:+values.at(-1).toFixed(2)};};
 const report={environment:'Local headless Chrome, all page images loaded; not a real mobile device',movieOpenToSecondFrame:stats(timings.open),longTasks:timings.longTasks,portraitFrameIntervals:stats(frames),blankFrameIntervals:stats(baseline)};
 await fs.writeFile('docs/screenshots/performance-results.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
