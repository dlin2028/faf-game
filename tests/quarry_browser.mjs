// Build four extractors through the browser against one network pilot and 14 native bots.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const child=spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last','1400',
  '--pace','40','--seed','91','--quarry','--bot','2'],{stdio:['ignore','pipe','inherit']});
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
const done=once(child,'close');
try {
  const {value:run}=await lines.next();
  console.log(run);
  const url=(await lines.next()).value.split(' ').at(-1);
  const viewport={width:1280,height:800};
  const page=await browser.newPage({viewport,recordVideo:{dir:run,size:viewport}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE');
  await page.waitForFunction(()=>document.querySelector('#time').textContent>='00:06');
  await page.screenshot({path:run+'/deposits.png'});
  const r=await page.locator('#radar').boundingBox();
  const click=(x,z)=>page.mouse.click(r.x+x*r.width/256,r.y+z*r.height/256);
  let built=0;
  for(const [x,z] of [[68.5,16.5],[68.5,30.5],[84.5,30.5],[84.5,16.5]]) {
    if(!built) {
      // Select the first deposit directly in the 3D scene.
      await page.mouse.click(508,246);
    } else {
      if(built===1) await page.locator('#pump').click();
      else await page.keyboard.press('p');
      await click(x,z);
    }
    await page.waitForFunction(n=>document.querySelector('#ally span').textContent.startsWith(n+' active'),++built,{timeout:8500});
  }
  await page.mouse.move(640,400);
  await page.screenshot({path:run+'/quarry.png'});
  await click(68.5,30.5);
  await page.mouse.move(640,400);
  for(let i=0;i<3;i++) await page.mouse.wheel(0,-250);
  await page.waitForTimeout(1500);
  await page.screenshot({path:run+'/pump.png'});
  for(let i=0;i<9;i++) await page.mouse.wheel(0,250);
  await page.waitForTimeout(1800);
  await page.screenshot({path:run+'/strategic.png'});
  await page.keyboard.press('Space');
  await page.locator('#result').waitFor({state:'visible',timeout:35000});
  await page.screenshot({path:run+'/result.png'});
  assert.equal(await page.locator('#result strong').textContent(),'Defeat');
  assert.match(await page.locator('#result span').textContent(),/15 – 16 pumps/);
  await page.waitForTimeout(1400);
  const video=page.video();
  await page.context().close();
  console.log(await video.path());
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  assert.deepEqual(errors,[]);
  const report=JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(report.map,'quarry');
  assert.equal(report.bots,14);
  assert.equal(report.commands,8);
  assert.equal(report.pilots[2].decisions.length,4);
  assert.equal(report.winner,2);
  assert.equal(report.ticks,811);
  assert.equal(report.ended,true);
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
