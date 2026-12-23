// Full game driven by clicks on each player's strategic map.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
const engage=process.argv.includes('engage');
const solo=process.argv.includes('bot');
const front=process.argv.includes('front');
const teams=front || process.argv.includes('teams');
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const child=spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last','1850','--pace','26',...(solo?['--bot','2']:[]),...(front?['--front']:teams?['--allies','adaptive']:[])],
  {stdio:['ignore','pipe','inherit']});
const done=once(child,'close');
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
try {
  const {value:run}=await lines.next();
  console.log(run);
  const urls=[],errors=[];
  for(let i=0;i<(solo?1:2);i++) urls.push((await lines.next()).value.split(' ').at(-1));
  const viewport={width:1280,height:800};
  const pages=await Promise.all(urls.map(async(url,i)=>{
    const page=await browser.newPage({viewport,...(i?{}:{recordVideo:{dir:run,size:viewport}})});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE');
    return page;
  }));
  async function mapClick(page,x,button) {
    const r=await page.locator('#radar').boundingBox();
    await page.mouse.click(r.x+x*r.width/128,r.y+64.5*r.height/128,{button});
  }
  const [one,two]=pages;
  if(solo) assert.match(await one.locator('#call').textContent(),/VS CPU/);
  if(front) await one.waitForFunction(()=>document.querySelector('#time').textContent==='00:03');
  if(engage) {
    await one.waitForFunction(()=>document.querySelector('#time').textContent>='00:06');
    await Promise.all(pages.map(async(p,i)=>{
      await p.locator('#engage').click();
      await mapClick(p,i?27.5:100.5,'left');
    }));
  } else {
    await Promise.all(pages.map((p,i)=>mapClick(p,i?68.5:60.5,'right')));
  }
  await one.mouse.move(640,400);
  await one.mouse.wheel(0,680);
  await mapClick(one,64,'left');
  await one.waitForTimeout(1300);
  await one.screenshot({path:run+'/approach.png'});
  await one.locator('#enemy').waitFor({state:'visible',timeout:16000});
  await one.mouse.move(640,400);
  await one.mouse.wheel(0,-560);
  await mapClick(one,64,'left');
  await one.waitForTimeout(3300);
  await one.screenshot({path:run+'/duel.png'});
  await one.waitForTimeout(6300);
  await one.mouse.wheel(0,-160);
  await one.waitForTimeout(2200);
  await one.screenshot({path:run+'/exchange.png'});
  if(teams) {
    await one.locator('#ally').waitFor({state:'visible'});
    await one.waitForFunction(n=>Number(document.querySelector('#ally span').textContent.split(' ').at(-1))>=n,front?7:1);
    if(front) assert.match(await one.locator('#ally b').textContent(),/7 allies/);
    const r=await one.locator('#radar').boundingBox();
    await one.mouse.click(r.x+(front?15:23)*r.width/128,r.y+100*r.height/128);
    await one.mouse.wheel(0,310);
    await one.waitForTimeout(2000);
    await one.screenshot({path:run+'/ally.png'});
    if(front) {
      await one.mouse.move(640,400);
      for(let i=0;i<6;i++) await one.mouse.wheel(0,300);
      await one.waitForTimeout(1600);
      await one.screenshot({path:run+'/front.png'});
      for(let i=0;i<6;i++) await one.mouse.wheel(0,-300);
    }
    await mapClick(one,64,'left');
    await one.mouse.wheel(0,-290);
  }
  await one.mouse.wheel(0,210);
  await Promise.all(pages.map(p=>p.locator('#result').waitFor({state:'visible',timeout:45000})));
  assert.deepEqual(await Promise.all(pages.map(p=>p.locator('#result strong').textContent())),solo?['Victory']:['Victory','Defeat']);
  await one.screenshot({path:run+'/victory.png'});
  if(!solo) await two.screenshot({path:run+'/defeat.png'});
  await one.waitForTimeout(1800);
  const video=one.video();
  await Promise.all(pages.map(page=>page.context().close()));
  console.log(await video.path());
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  assert.deepEqual(errors,[]);
  const report=JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(report.commands,2);
  if(engage) {
    for(const side of ['offer','answer'].slice(0,pages.length)) {
      const commands=(await readFile(run+'/'+side+'/view.jsonl','utf8')).trim().split('\n')
        .flatMap(line=>JSON.parse(line).cmds??[]);
      assert.deepEqual(commands.map(c=>[c.type,c.clear]),[['AggressiveMove',1]]);
    }
  }
  assert.equal(report.bots??0,front?14:teams?2:0);
  assert.equal(report.winner,1);
  if(solo) assert.equal(report.pilots[2].decisions[0].reason,'advance');
  assert.equal(report.ticks,report.decided+2);
  assert.equal(report.ended,true);
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
