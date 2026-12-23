// Build a base and lead a tank column against an observation-driven network opponent.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const child=spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last','4800',
  '--pace','25','--delta','--bot','2'],{stdio:['ignore','pipe','inherit']});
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
  page.on('response',r=>{if(!r.ok()) errors.push([r.url(),r.status()]);});
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE');
  assert.match(await page.title(),/Delta Duel/);
  const at=stamp=>page.waitForFunction(time=>document.querySelector('#time').textContent>=time,
    stamp,{timeout:30000});
  const shot=name=>page.screenshot({path:run+'/'+name+'.png'});
  const key=k=>page.keyboard.press(k);
  const r=await page.locator('#radar').boundingBox();
  const click=(x,z,button='left')=>page.mouse.click(r.x+x*r.width/256,r.y+z*r.height/256,{button});
  await at('00:06');
  for(const [n,z] of [[1,106.5],[2,120.5]]) {
    await key('p');
    await click(68.5,z);
    await page.waitForFunction(n=>document.querySelector('#ally span').textContent.startsWith(n+' active'),n,
      {timeout:6000});
  }
  await key('b');
  await click(76.5,116.5);
  await at('00:40');
  await key('f');
  await click(82.5,114.5);
  await page.mouse.move(640,400);
  await at('01:13');
  await key('Tab');
  assert.equal(await page.locator('#unitName').textContent(),'Foundry');
  await page.locator('#lance').click({timeout:2500});
  for(let i=1;i<6;i++) await key('t');
  await page.mouse.move(640,400);
  await at('01:34');
  await shot('base');
  await at('02:04');
  await shot('defense');
  await at('02:38');
  await shot('reserves');
  await at('02:59');
  await key('h');
  await key('g');
  await click(180,114);
  await key('Space');
  await click(121,114,'right');
  await click(105,114);
  await page.mouse.move(640,400);
  await at('03:11');
  await shot('column');
  await click(123,114);
  await at('03:31');
  await shot('advance');
  await at('03:51');
  await shot('battle');
  await page.locator('#result').waitFor({state:'visible',timeout:64000});
  await shot('result');
  assert.equal(await page.locator('#result strong').textContent(),'Victory');
  assert.match(await page.locator('#result span').textContent(),/lost their commander/);
  await page.waitForTimeout(1100);
  const video=page.video();
  await page.context().close();
  console.log(await video.path());
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  assert.deepEqual(errors,[]);
  const report=JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(report.map,'delta');
  assert.equal(report.winner,1);
  assert.equal(report.ended,true);
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
  assert.equal(report.pilots[2].style,'delta');
  const frames=(await readFile(run+'/offer/view.jsonl','utf8')).trim().split('\n').map(line=>JSON.parse(line));
  const orders=frames.flatMap(f=>f.cmds??[]);
  assert.deepEqual(orders.slice(0,4).map(o=>o.bp),['ueb1103','ueb1103','ueb1101','ueb0101']);
  assert.equal(orders.filter(o=>o.bp==='uel0201').length,6);
  assert.ok(orders.filter(o=>o.type==='AggressiveMove').length>=2);
  assert.equal(orders.at(-1).type,'Move');
  const audit=spawn('python3',['tools/review.py',run],{stdio:'inherit'});
  assert.deepEqual(await once(audit,'close'),[0,null]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
