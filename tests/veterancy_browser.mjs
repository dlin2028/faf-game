// Play a March convoy in two browser contexts and inspect a wounded veteran.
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
const child=spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--march','--last','3950','--pace','22'],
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
    stamp,{timeout:38000});
  const photo=name=>attacker.screenshot({path:run+'/'+name+'.png'});
  async function map(page,x,z,button='left') {
    const r=await page.locator('#radar').boundingBox();
    await page.mouse.click(r.x+x*r.width/128,r.y+z*r.height/128,{button});
  }
  async function zoom(amount) {
    await attacker.mouse.move(640,400);
    await attacker.mouse.wheel(0,amount);
  }
  async function deploy(name,x) {
    // Older units may still be in the pass, or their IDs already reused.
    for(let tries=0;tries<8;tries++) {
      await defender.keyboard.press('Tab');
      if(await defender.locator('#unitName').textContent()!==name) continue;
      if(parseFloat((await defender.locator('#coords').textContent()).slice(2))>40) continue;
      await map(defender,x,64.5,'right');
      return;
    }
    assert.fail('No '+name+' at the factory');
  }
  await at('00:06');
  for(const [page,x] of [[defender,30.5],[attacker,96.5]]) {
    await page.keyboard.press('f');
    await map(page,x,64.5);
  }
  await zoom(220);
  await map(attacker,99,64);
  await at('00:41');
  for(const page of pages) await page.keyboard.press('Tab');
  await attacker.keyboard.press('t');
  for(let i=0;i<6;i++) await defender.keyboard.press('e');
  await defender.keyboard.press('k');
  await at('01:00');
  await attacker.keyboard.press('Tab');
  assert.equal(await attacker.locator('#unitName').textContent(),'Lance');
  const rank=attacker.locator('#rank');
  assert.equal(await rank.isHidden(),true);
  await map(attacker,68.5,64.5,'right');
  await deploy('Fitter',58.5);
  await at('01:07');
  await map(attacker,79,64);
  await at('01:15');
  await map(attacker,62.5,64.5);
  await zoom(-75);
  for(const stamp of ['01:18','01:35','01:52','02:09','02:26']) {
    await at(stamp);
    await deploy('Fitter',58.5);
    if(stamp==='02:09') {
      assert.equal(await rank.textContent(),'★ 1');
      assert.equal(await attacker.locator('#health').textContent(),'154 / 154 HP');
      await photo('promoted');
    }
  }
  await at('02:32');
  await deploy('Kite',55.5);
  await at('02:43');
  await photo('damaged');
  await map(attacker,68.5,64.5);
  await zoom(-255);
  await at('02:51');
  assert.equal(await rank.textContent(),'★ 2');
  assert.equal(await attacker.locator('#health').textContent(),'168 / 168 HP');
  await photo('veteran');
  await zoom(540);
  await at('03:10');
  for(const page of pages) {
    await page.keyboard.press('Space');
    await page.keyboard.press('g');
    await map(page,64.5,64.5);
  }
  assert.equal(await rank.isHidden(),true);
  await map(attacker,64,64);
  await at('03:55');
  await zoom(-135);
  await photo('battle');
  await Promise.all(pages.map(p=>p.locator('#result').waitFor({state:'visible',timeout:36000})));
  assert.deepEqual(await Promise.all(pages.map(p=>p.locator('#result strong').textContent())),['Victory','Defeat']);
  await photo('finish');
  const video=attacker.video();
  await Promise.all(pages.map(page=>page.context().close()));
  console.log(await video.path());
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  assert.deepEqual(errors,[]);
  const result=JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(result.ended,true);
  assert.deepEqual(result.desync_reports,[0,0]);
  execFileSync('python3',['tools/review.py',run],{stdio:'inherit'});
  execFileSync('python3',['tests/veterancy.py','--audit',run],{stdio:'inherit'});
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
