// Render a measured frame from tests/capture.py or tests/easy_front.py. Networking and simulation
// are tested separately. This checks the presentation of native observations.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {chromium} from 'playwright-core';

const run=process.argv[2];
assert.ok(run,'Pass a March Front pair directory');
const report=JSON.parse(await readFile(join(run,'report.json')));
assert.equal(report.map,'marchfront');
assert.equal(report.native_ai,16);
assert.equal(report.differences,0);
const easy=report.personality==='easy';
const path=join(run,'offer',easy?'army0':'army7','view.jsonl');
const data=await readFile(path).catch(async e=>{
  if(e.code!=='ENOENT') throw e;
  return gunzipSync(await readFile(path+'.gz'));
});
const tick=easy?2531:1608;
const view=JSON.parse(data.toString().split('\n')[tick+1]);
assert.equal(view.beat,tick);
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const name=new URL(route.request().url()).pathname.slice(1);
    if(name==='state') return route.fulfill({json:{view,seat:easy?0:1,automated:true,front:true,
      march:true,allies:report.personality,exhibition:'marchfront',profile:report.personality}});
    const directory=name.startsWith('three.')?'node_modules/three/build':'web';
    return route.fulfill({path:join(directory,name||'index.html')});
  });
  await page.goto('http://127.0.0.1/');
  await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE');
  if(easy) {
    assert.equal(view.own.filter(u=>u[1]==='uel0106').length,1);
    for(let i=0;i<view.own.length;i++) {
      await page.keyboard.press('Tab');
      if(await page.locator('#unitName').textContent()==='Skipper') break;
    }
    assert.equal(await page.locator('#unitName').textContent(),'Skipper');
    assert.match(await page.locator('#unitId').textContent(),/UEL0106/);
    await page.mouse.move(640,400);
    await page.mouse.wheel(0,-280);
    await page.waitForTimeout(500);
  } else {
    const site=view.own.find(u=>u[1]==='uab3101');
    assert.ok(site && site[7]>0 && site[7]<1);
    const map=await page.locator('#radar').boundingBox();
    await page.mouse.click(map.x+map.width*site[2]/128,map.y+map.height*site[4]/128);
    await page.mouse.move(640,400);
    await page.mouse.wheel(0,-300);
    await page.waitForTimeout(500);
    await page.mouse.click(678,362);
    assert.equal(await page.locator('#unitName').textContent(),'Beacon');
    assert.match(await page.locator('#unitId').textContent(),/RADAR/);
  }
  assert.equal(await page.locator('#move').isVisible(),false);
  assert.deepEqual(errors,[]);
  await page.screenshot({path:join(run,easy?'skipper.png':'beacon.png')});
  console.log(easy?'PASS Skipper selection at tick 2531, army 1':'PASS radar construction at tick 1608, army 8');
} finally {
  await browser.close();
}
