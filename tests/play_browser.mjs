// Exercise real native peers and a private browser window for each command source.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair = process.argv[2] ?? 'ii';
const browser = await chromium.launch({
  channel:'chrome', headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']
});
const industry = process.argv[3] === 'industry';
const last = industry ? 1120 : 490;
const child = spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last',String(last),'--pace',industry?'40':'65'],
                    {stdio:['ignore','pipe','inherit']});
const done = once(child,'close');
const lines = createInterface({input:child.stdout})[Symbol.asyncIterator]();
try {
  const {value:run} = await lines.next();
  assert.ok(run);
  console.log(run);
  const errors = [];
  const urls = [];
  for(let i=0;i<2;i++) urls.push((await lines.next()).value.split(' ').at(-1));
  const viewport = {width:1280,height:800};
  const pages = await Promise.all(urls.map(async (url,i)=>{
    const options = i ? {} : {recordVideo:{dir:run,size:viewport}};
    const page = await browser.newPage({viewport,...options});
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE'
      && document.querySelector('#m').textContent==='650',null,{timeout:15000});
    assert.equal(await page.locator('#call').textContent(),'PILOT 0'+(i+1));
    return page;
  }));
  const [one,two] = pages;
  const coords = await Promise.all(pages.map(p=>p.locator('#coords').textContent()));
  await one.waitForTimeout(850);
  await one.screenshot({path:run+'/landing.png'});
  await one.waitForFunction(()=>document.querySelector('#time').textContent>='00:06');
  if(industry) {
    const both=fn=>Promise.all(pages.map(fn));
    const at=stamp=>both(p=>p.waitForFunction(time=>document.querySelector('#time').textContent>=time,
        stamp,{timeout:20000}));
    const target=async (page,x,z,button='left')=>{
      const area=await page.locator('#radar').boundingBox();
      await page.mouse.click(area.x+area.width*x/128,area.y+area.height*z/128,{button});
    };
    const work=kind=>both(p=>p.waitForFunction(name=>!document.querySelector('#work').hidden &&
        document.querySelector('#work span').textContent===name,kind,{timeout:4000}));
    await both(async (p,i)=>{
      await p.keyboard.press('f');
      await target(p,i?96.5:30.5,64.5);
    });
    await work('Foundry');
    await at('00:22');
    await one.screenshot({path:run+'/construction.png'});
    await at('00:41');
    await both(async p=>{
      await p.keyboard.press('Tab');
      assert.equal(await p.locator('#unitName').textContent(),'Foundry');
      await p.locator('#fitter').click();
    });
    await work('Fitter');
    await at('00:50');
    await one.screenshot({path:run+'/foundry.png'});
    await at('01:00');
    await both(async (p,i)=>{
      await p.keyboard.press('Tab');
      assert.equal(await p.locator('#unitName').textContent(),'Fitter');
      await target(p,i?102:36,65,'right');
    });
    await at('01:09');
    await both(async (p,i)=>{
      await p.keyboard.press('b');
      await target(p,i?102.5:36.5,68.5);
    });
    await work('Dynamo');
    await at('01:20');
    await one.screenshot({path:run+'/fitter.png'});
    await both(p=>p.waitForFunction(()=>document.querySelector('#de').textContent==='+40',
      null,{timeout:14000}));
    await one.keyboard.press('Space');
    await one.mouse.move(640,400);
    await one.mouse.wheel(0,280);
    await one.mouse.wheel(0,165);
    await one.waitForTimeout(850);
    await one.screenshot({path:run+'/base.png'});
    await one.mouse.click(20,180);
    await one.mouse.click(747,419);
    assert.equal(await one.locator('#unitName').textContent(),'Foundry');
    await one.mouse.click(961,475);
    assert.equal(await one.locator('#unitName').textContent(),'Fitter');
    await one.mouse.click(549,350);
    assert.equal(await one.locator('#unitName').textContent(),'Marshal');
    assert.equal(await one.locator('#selection').isVisible(),true);
  } else {
    await one.locator('#build').click();
    await one.mouse.move(957,471);
    await one.waitForTimeout(300);
    await one.mouse.click(957,471);
    await two.keyboard.press('b');
    await two.mouse.click(431,358);
    await Promise.all(pages.map(p=>p.locator('#work').waitFor({state:'visible',timeout:5000})));
    await one.waitForTimeout(3900);
    await one.screenshot({path:run+'/foundation.png'});
    await Promise.all(pages.map(p=>p.waitForFunction(()=>document.querySelector('#de').textContent==='+40',
      null,{timeout:12000})));
    await one.waitForTimeout(800);
    await one.screenshot({path:run+'/dynamo.png'});
    await one.mouse.click(810,265,{button:'right'});
    await two.keyboard.press('m');
    await two.mouse.click(405,545);
    await Promise.all(pages.map((p,i)=>p.waitForFunction(start=>
      document.querySelector('#coords').textContent!==start,coords[i],{timeout:7500})));
    await one.waitForTimeout(550);
    await one.screenshot({path:run+'/move.png'});
    await two.screenshot({path:run+'/opponent.png'});
    await one.mouse.move(640,400);
    for(let i=0;i<7;i++) {
      await one.mouse.wheel(0,300);
      await one.waitForTimeout(110);
    }
    await one.waitForTimeout(1200);
    await one.screenshot({path:run+'/strategic.png'});
    await one.keyboard.press('Space');
    await one.waitForTimeout(1400);
    await one.mouse.click(470,300,{button:'right'});
    await one.waitForTimeout(2900);
  }
  for(const page of pages) assert.equal(await page.locator('#link').textContent(),'LIVE');
  const video = one.video();
  await Promise.all(pages.map(page=>page.context().close()));
  console.log(await video.path());
  assert.deepEqual(errors,[]);
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  const report = JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(report.ticks,last+1);
  assert.equal(report.commands,industry?8:5);
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
