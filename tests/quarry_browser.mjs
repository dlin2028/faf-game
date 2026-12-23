// Play against a mining pilot or direct both armies with 14 native bots.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
const armor=process.argv.includes('armor');
const raid=armor || process.argv.includes('raid');
const native=process.argv.includes('native');
assert.ok(!raid || !native,'The two-player raid needs both windows');
const unit=armor?'Lance':'Kite';
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const child=spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last','1400',
  '--pace','40','--seed','91','--quarry',...(raid?[]:native?['--opponent','rush']:['--bot','2'])],
  {stdio:['ignore','pipe','inherit']});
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
  const rival=raid?await browser.newPage({viewport}):null;
  if(rival) {
    rival.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    await rival.goto((await lines.next()).value.split(' ').at(-1));
  }
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE');
  if(native) assert.match(await page.locator('#call').textContent(),/VS RUSH AI/);
  await page.waitForFunction(()=>document.querySelector('#time').textContent>='00:06');
  await page.screenshot({path:run+'/deposits.png'});
  const r=await page.locator('#radar').boundingBox();
  const click=(x,z)=>page.mouse.click(r.x+x*r.width/256,r.y+z*r.height/256);
  if(raid) {
    const both=fn=>Promise.all([page,rival].map(fn));
    const at=stamp=>both(p=>p.waitForFunction(time=>document.querySelector('#time').textContent>=time,
      stamp,{timeout:22000}));
    const order=async(p,x,z,button='left')=>{
      const box=await p.locator('#radar').boundingBox();
      await p.mouse.click(box.x+x*box.width/256,box.y+z*box.height/256,{button});
    };
    await both(async(p,i)=>{
      await p.keyboard.press('f');
      await order(p,i?172.5:82.5,22.5);
    });
    await page.mouse.move(640,400);
    await at('00:26');
    await page.screenshot({path:run+'/foundry.png'});
    await at(armor?'00:40':'00:41');
    await both(async p=>{
      await p.keyboard.press('Tab');
      if(armor && p===rival) await p.keyboard.press('t');
      else await p.locator(armor?'#lance':'#kite').click({timeout:3000});
    });
    await at(armor?'00:59':'00:53');
    await both(async(p,i)=>{
      await p.keyboard.press('Tab');
      assert.equal(await p.locator('#unitName').textContent(),unit);
      await order(p,i?135:121,16,'right');
    });
    await at(armor?'01:01':'00:56');
    await both(async(p,i)=>{
      await p.keyboard.press('Space');
      await p.keyboard.press('p');
      await order(p,i?188.5:68.5,16.5);
    });
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#unitName').textContent(),unit);
    await page.mouse.move(640,400);
    await page.mouse.wheel(0,-200);
    await click(128,16);
    await at(armor?'01:15':'01:06');
    await page.screenshot({path:run+'/exchange.png'});
    await at(armor?'01:17':'01:10');
    await page.screenshot({path:run+'/skirmish.png'});
    await at(armor?'01:23':'01:16');
    await page.keyboard.press('Space');
  } else {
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
  }
  await page.locator('#result').waitFor({state:'visible',timeout:35000});
  await page.screenshot({path:run+'/result.png'});
  assert.equal(await page.locator('#result strong').textContent(),native?'Victory':'Defeat');
  assert.match(await page.locator('#result span').textContent(),raid?/15 – 17 pumps/:native?/17 – 13 pumps/:/15 – 16 pumps/);
  if(rival) {
    await rival.locator('#result').waitFor({state:'visible',timeout:4500});
    assert.equal(await rival.locator('#result strong').textContent(),'Victory');
    await rival.close();
  }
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
  assert.equal(report.commands,native?4:8);
  if(native) {
    assert.equal(report.opponent,'rush');
    assert.equal(report.native_ai,15);
    assert.equal(report.pilots,undefined);
  } else if(!raid) assert.equal(report.pilots[2].decisions.length,4);
  assert.equal(report.winner,native?1:2);
  assert.equal(report.ticks,raid?900:native?818:811);
  assert.equal(report.ended,true);
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
