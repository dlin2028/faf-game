// Drive a full Basin siege in two isolated browser contexts, recording the attacker.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
assert.ok(['rr','ii','ir','ri'].includes(pair));
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const child=spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last','3500','--pace','26'],
  {stdio:['ignore','pipe','inherit']});
const done=once(child,'close');
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();

try {
  const {value:run}=await lines.next();
  console.log(run);
  const urls=[],errors=[];
  for(let i=0;i<2;i++) urls.push((await lines.next()).value.split(' ').at(-1));
  const viewport={width:1280,height:800};
  const pages=await Promise.all(urls.map(async(url,i)=>{
    const page=await browser.newPage({viewport,...(i?{recordVideo:{dir:run,size:viewport}}:{})});
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message);});
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE');
    return page;
  }));
  const [defender,attacker]=pages;
  const at=stamp=>attacker.waitForFunction(t=>document.querySelector('#time').textContent>=t,
    stamp,{timeout:23000});
  const photo=name=>attacker.screenshot({path:run+'/'+name+'.png'});
  async function map(page,x,z,button='left') {
    const r=await page.locator('#radar').boundingBox();
    await page.mouse.click(r.x+x*r.width/128,r.y+z*r.height/128,{button});
  }
  async function zoom(amount) {
    await attacker.mouse.move(640,400);
    await attacker.mouse.wheel(0,amount);
  }
  await at('00:06');
  await defender.keyboard.press('b');
  await map(defender,18.5,64.5);
  await attacker.keyboard.press('f');
  await map(attacker,96.5,64.5);
  await zoom(240);
  await map(attacker,99,65);
  await at('00:31');
  await photo('construction');
  await at('00:41');
  await attacker.keyboard.press('Tab');
  await attacker.locator('#kite').click({timeout:3000});
  for(let i=0;i<4;i++) await attacker.keyboard.press('t');
  await at('00:51');
  await attacker.keyboard.press('Tab');
  assert.equal(await attacker.locator('#unitName').textContent(),'Kite');
  await map(attacker,47.5,69.5,'right');
  await zoom(220);
  await at('01:03');
  await photo('rollout');
  for(const [k,stamp] of ['01:06','01:23','01:40','01:57'].entries()) {
    await at(stamp);
    await attacker.keyboard.press('Tab');
    assert.equal(await attacker.locator('#unitName').textContent(),'Lance');
    await map(attacker,k===2?44.5:47.5,60.5+2*k,'right');
    await map(attacker,k===3?36:72,64);
    if(k===0) await zoom(220);
    if(k===2) {
      await at('01:50');
      await photo('advance');
    }
  }
  await at('02:02');
  await photo('counterfire');
  await zoom(-225);
  await map(attacker,46,64);
  await at('02:21');
  await photo('battery');
  await zoom(180);
  await map(attacker,36,64);
  await at('02:48');
  await photo('siege');
  await zoom(-240);
  await map(attacker,24.5,64.5);
  await at('03:00');
  await zoom(-245);
  await at('03:29');
  await photo('impact');
  await zoom(230);
  await at('03:58');
  await zoom(230);
  await map(attacker,36,64);
  await attacker.locator('#enemy').waitFor({state:'visible',timeout:3000});
  await Promise.all(pages.map(p=>p.locator('#result').waitFor({state:'visible',timeout:35000})));
  assert.deepEqual(await Promise.all(pages.map(p=>p.locator('#result strong').textContent())),['Defeat','Victory']);
  await photo('victory');
  await defender.screenshot({path:run+'/defeat.png'});
  await attacker.waitForTimeout(1600);
  const video=attacker.video();
  await Promise.all(pages.map(page=>page.context().close()));
  console.log(await video.path());
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  assert.deepEqual(errors,[]);
  const result=JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(result.commands,12);
  assert.equal(result.winner,2);
  assert.equal(result.ended,true);
  assert.deepEqual(result.desync_reports,[0,0]);
  execFileSync('python3',['tests/siege.py','--audit',run],{stdio:'inherit'});
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
