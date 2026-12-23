// Drive a full Basin siege in two isolated browser contexts, recording the attacker.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
const group=process.argv[3]==='group';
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
  if(group) {
    await at('01:58');
    await attacker.keyboard.press('h');
    const name=attacker.locator('#unitName');
    assert.equal(await name.textContent(),'4 Lances');
    await attacker.keyboard.press('Control+1');
    await attacker.keyboard.press('Space');
    assert.equal(await name.textContent(),'Marshal');
    await attacker.waitForTimeout(400);
    await attacker.keyboard.down('Shift');
    await attacker.mouse.click(640,375);
    await attacker.keyboard.up('Shift');
    assert.ok(await attacker.locator('#selection').isHidden());
    await attacker.keyboard.press('1');
    assert.equal(await name.textContent(),'4 Lances');
    await map(attacker,97,69);
    await attacker.waitForTimeout(450);
    await attacker.keyboard.down('Shift');
    await attacker.mouse.move(300,165);
    await attacker.mouse.down();
    await attacker.mouse.move(970,600,{steps:5});
    await attacker.mouse.up();
    await attacker.keyboard.up('Shift');
    assert.equal(await name.textContent(),'4 Lances');
    await photo('group');
    await map(attacker,74.5,64.5,'right');
    await attacker.keyboard.press('g');
    await attacker.keyboard.down('Shift');
    await map(attacker,47.5,64.5);
    await attacker.keyboard.up('Shift');
    await attacker.keyboard.press('Escape');
    await attacker.keyboard.press('Escape');
    await attacker.locator('#groups button').click();
    assert.equal(await name.textContent(),'4 Lances');
    await at('02:09');
    await map(attacker,79,64);
    await at('02:13');
    await photo('column');
    await map(attacker,49,64);
    // Attack-move may halt on radar just outside effective weapon range.
    // Step into a firing line with a direct replacement order.
    await at('02:43');
    await photo('battery');
    await map(attacker,47.5,64.5,'right');
    await zoom(385);
    await map(attacker,36,64);
    await at('03:11');
    await photo('siege');
    await at('03:44');
  } else {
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
  }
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
  assert.equal(result.commands,group?20:12);
  assert.equal(result.winner,2);
  assert.equal(result.ended,true);
  assert.deepEqual(result.desync_reports,[0,0]);
  if(group) {
    execFileSync('python3',['tools/review.py',run],{stdio:'inherit'});
    const frames=(await readFile(run+'/answer/view.jsonl','utf8')).trim().split('\n').slice(1).map(JSON.parse);
    const orders=frames.flatMap(f=>f.cmds).slice(-12);
    const tanks=frames[1170].own.filter(u=>u[1]==='ual0201' && u[7]===1).map(u=>u[0]).sort();
    assert.equal(tanks.length,4);
    for(const [i,action] of ['Move','AggressiveMove','Move'].entries()) {
      const batch=orders.slice(4*i,4*i+4);
      assert.deepEqual(batch.flatMap(c=>c.units).sort(),tanks);
      assert.ok(batch.every(c=>c.type===action && c.clear===Number(i!==1)));
      const centers=batch.map(c=>c.target.ground);
      assert.ok(centers.every(p=>Math.abs(p[0]-(i?47.5:74.5))<1));
      assert.ok(centers.every((p,j)=>Math.abs(p[2]-(61.5+2*j))<1));
    }
    console.log('PASS four group moves, four queued attacks, four replacements and victory');
  } else execFileSync('python3',['tests/siege.py','--audit',run],{stdio:'inherit'});
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
