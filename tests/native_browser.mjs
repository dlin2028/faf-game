// Exercise both perspectives of a read-only 16-bot exhibition.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
const scenario=process.argv[3]??'firstblood';
const quarry=scenario==='quarry', front=scenario==='marchfront';
const adaptive=process.argv[4]==='adaptive';
const easy=process.argv[4]==='easy';
const reversed=process.argv[4]==='reversed';
if (process.argv[4]) assert.ok(front && (adaptive || easy || reversed),'expected marchfront adaptive, easy or reversed');
const options=reversed?['--factions','2','1','--seed','311']:easy?['--allies','easy','--seed','841']:adaptive?['--allies','adaptive','--seed','91']:[];
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const child=spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last',adaptive || easy?'4400':front?'3600':'1300',
  '--pace','32','--watch',scenario,...options],{stdio:['ignore','pipe','inherit']});
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
const done=once(child,'close');
try {
  const run=(await lines.next()).value;
  console.log(run);
  const first=(await lines.next()).value.split(' ').at(-1);
  const second=(await lines.next()).value.split(' ').at(-1);
  const viewport={width:1280,height:800};
  const page=await browser.newPage({viewport,recordVideo:{dir:run,size:viewport}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  const at=stamp=>page.waitForFunction(t=>document.querySelector('#time').textContent>=t,stamp,{timeout:25000});
  async function check(url,id) {
    await page.waitForURL(url);
    await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE');
    assert.match(await page.locator('#call').textContent(),new RegExp('ARMY 0'+id));
    assert.equal(await page.locator('#build').isVisible(),false);
    assert.equal(await page.locator('#move').isVisible(),false);
    const response=await page.request.post(url+'move',{
      headers:{Origin:new URL(url).origin},data:{unit:(id-1)*1048576,x:32,z:32}
    });
    assert.equal(response.status(),403,'spectator cannot send a move');
  }
  await page.goto(first);
  await check(first,1);
  await at('00:08');
  await page.mouse.move(640,400);
  await page.mouse.wheel(0,350);
  await at('00:21');
  await page.screenshot({path:run+'/early.png'});
  await page.locator('#switch').click();
  await check(second,2);
  await page.mouse.move(640,400);
  await page.mouse.wheel(0,420);
  await at('00:42');
  await page.screenshot({path:run+'/rival.png'});
  await page.locator('#switch').click();
  await check(first,1);
  await page.mouse.move(640,400);
  for(let i=0;i<5;i++) await page.mouse.wheel(0,280);
  await at('01:05');
  await page.screenshot({path:run+'/strategic.png'});
  await page.keyboard.press('Space');
  await page.mouse.wheel(0,380);
  await at('01:20');
  await page.screenshot({path:run+'/bases.png'});
  if(!quarry) {
    await at('01:40');
    await page.screenshot({path:run+'/battle.png'});
  }
  if(front) {
    assert.equal(await page.title(),'March Front · faf-game');
    await at('02:05');
    await page.screenshot({path:run+'/capture.png'});
    await page.locator('#switch').click();
    await check(second,2);
    await page.mouse.move(640,400);
    await page.mouse.wheel(0,650);
    await at('02:48');
    await page.screenshot({path:run+'/counter.png'});
    await page.mouse.wheel(0,1300);
    await at('03:25');
    await page.screenshot({path:run+'/reserves.png'});
    await page.locator('#switch').click();
    await check(first,1);
    await at('04:08');
    await page.mouse.move(640,400);
    await page.mouse.wheel(0,520);
    await page.screenshot({path:run+'/advance.png'});
    await at('04:27');
    await page.keyboard.press('Space');
    await at('04:38');
    await page.mouse.wheel(0,290);
    await at(reversed?'04:40':'05:00');
    await page.screenshot({path:run+'/clash.png'});
    await at(reversed?'04:46':'05:28');
    await page.screenshot({path:run+'/last-stand.png'});
    if(easy) {
      await page.locator('#switch').click();
      await check(second,2);
      await page.mouse.move(640,400);
      await page.mouse.wheel(0,720);
      await at('05:53');
      await page.screenshot({path:run+'/rebuild.png'});
      await at('06:12');
      await page.locator('#switch').click();
      await check(first,1);
      await page.mouse.move(640,400);
      await page.mouse.wheel(0,410);
      await at('06:36');
      await page.screenshot({path:run+'/final.png'});
    } else if(adaptive) {
      await page.keyboard.press('Space');
      await at('05:54');
      await page.screenshot({path:run+'/defense.png'});
      await page.mouse.wheel(0,570);
      await at('06:25');
      await page.screenshot({path:run+'/guard.png'});
      await page.keyboard.press('Space');
      await at('06:48');
      await page.screenshot({path:run+'/final.png'});
    }
  }
  await page.locator('#result').waitFor({state:'visible',timeout:20000});
  await page.screenshot({path:run+'/result.png'});
  assert.equal(await page.locator('#result strong').textContent(),quarry || front?'Team 02 wins':'Team 01 wins');
  assert.match(await page.locator('#result span').textContent(),quarry?/15 – 18 pumps/:front?/lost a commander/:/lost a mobile unit/);
  await page.waitForTimeout(900);
  const video=page.video();
  await page.context().close();
  console.log(await video.path());
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  assert.deepEqual(errors,[]);
  const report=JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(report.map,scenario);
  assert.equal(report.native_ai,16);
  assert.equal(report.commands,0);
  assert.equal(report.decided,quarry?898:reversed?2877:easy?4089:adaptive?4152:front?3405:1115);
  assert.equal(report.ended,true);
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
