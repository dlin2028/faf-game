// Full game driven by clicks on each player's strategic map.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair=process.argv[2]??'ii';
const rally=process.argv.includes('rally');
const march=process.argv.includes('march');
const raid=process.argv.includes('raid');
const armor=process.argv.includes('armor');
const engage=process.argv.includes('engage');
const native=process.argv.includes('native');
const easy=process.argv.includes('easy');
const opponent=easy?'easy':'rush';
const solo=native || process.argv.includes('bot');
const front=process.argv.includes('front');
const outposts=process.argv.includes('outposts');
const watch=outposts || process.argv.includes('watch');
const breach=process.argv.includes('breach');
const reverse=process.argv.includes('reverse');
const stagger=process.argv.includes('stagger');
const late=stagger || process.argv.includes('late');
if(reverse) assert.ok(front && march && native && !easy && !breach);
if(late) assert.ok(breach);
if(breach) assert.ok(front && march && native && !easy);
if(watch) assert.ok(front && march && !solo && !engage);
const teams=front || process.argv.includes('teams');
if(easy) assert.ok(march && (native || (teams && !solo)));
if(native) assert.ok(march && !armor && !engage && !raid);
if(armor) assert.ok(march && solo && !teams && !engage);
if(march) assert.ok(!rally && !pair.includes('d'));
if(raid) assert.ok(!solo && !teams && !engage);
if(rally) assert.ok(!raid && !engage && !pair.includes('d'));
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']});
const child=spawn('python3',[
  '-u','tools/play.py','--pair',pair,'--no-open',
  '--last',watch?'2750':raid || armor?'2550':easy?'2050':'1850',
  '--pace',raid?'32':'26',
  ...(rally?['--rally']:march?['--march']:[]),
  ...(native?['--opponent',opponent]:solo?['--bot','2']:[]),
  ...(armor?['--style','armor']:[]),
  ...(front?['--front']:[]),
  ...(teams && (!front || easy)?['--allies',easy?'easy':'adaptive']:[]),
  ...(easy?['--seed','841']:[]),
  ...(reverse?['--seed','571','--factions','2','1']:[]),
],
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
  async function mapClick(page,x,button,z=64.5) {
    const r=await page.locator('#radar').boundingBox();
    await page.mouse.click(r.x+x*r.width/128,r.y+z*r.height/128,{button});
  }
  const [one,two]=pages;
  if(solo) assert.match(await one.locator('#call').textContent(),easy?/VS EASY AI/:native?/VS RUSH AI/:/VS CPU/);
  if(march) assert.equal(await one.locator('.ident b').textContent(),front?'MARCH FRONT':'MARCH');
  if(rally) {
    await one.locator('#rally').waitFor({state:'visible'});
    assert.equal(await one.locator('.ident b').textContent(),front?'RALLY FRONT':'RALLY');
  }
  if(front) await one.waitForFunction(()=>document.querySelector('#time').textContent==='00:03');
  if(watch) {
    // Follow construction and the first engineering party on the west flank.
    const at=stamp=>one.waitForFunction(time=>document.querySelector('#time').textContent>=time,stamp);
    await mapClick(one,13,'left',49);
    await at('00:42');
    await one.screenshot({path:run+'/works.png'});
    await at('01:11');
    await one.mouse.move(640,400);
    await one.mouse.wheel(0,900);
    await mapClick(one,40,'left',54);
    await at(outposts?'01:21':'01:38');
    await one.screenshot({path:run+'/columns.png'});
    await one.mouse.wheel(0,-900);
    await mapClick(one,46.5,'left');
    await at(outposts?'01:30':'01:59');
    if(outposts) await one.waitForTimeout(5*26);
  }
  const battleZ=raid?77.5:64.5;
  if(raid) {
    const both=fn=>Promise.all(pages.map(fn));
    const at=stamp=>both(p=>p.waitForFunction(time=>document.querySelector('#time').textContent>=time,
      stamp,{timeout:20000}));
    await at('00:06');
    await both(async(p,i)=>{
      await p.keyboard.press('f');
      await mapClick(p,i?96.5:30.5,'left');
    });
    await one.mouse.move(640,400);
    await one.mouse.wheel(0,350);
    await at('00:20');
    await one.screenshot({path:run+'/construction.png'});
    await at('00:41');
    await both(async p=>{
      await p.keyboard.press('Tab');
      await p.locator('#kite').click();
    });
    await at('00:53');
    await both(async(p,i)=>{
      await p.keyboard.press('Tab');
      assert.equal(await p.locator('#unitName').textContent(),'Kite');
      await mapClick(p,i?71:57,'right',45);
    });
    await one.mouse.move(640,400);
    await one.mouse.wheel(0,250);
    await mapClick(one,64,'left',45);
    await at('01:08');
    await one.screenshot({path:run+'/scouts.png'});
    await at('01:22');
    await both(async p=>{
      await p.keyboard.press('Space');
      await p.keyboard.press('g');
      await mapClick(p,64.5,'left',battleZ);
    });
  } else if(native) {
    await one.waitForFunction(()=>document.querySelector('#time').textContent>='00:03');
    if(late || reverse) await one.waitForFunction(()=>document.querySelector('#time').textContent>='00:11');
    // Let construction progress. The live recorder supplies the exact
    // delivery beat for the assertion below.
    if(stagger) await one.waitForTimeout(4*26);
    if(reverse) await one.waitForTimeout(5*26);
    await mapClick(one,reverse?77.5:breach?78.5:front?65.5:92.5,'right');
  } else if(engage) {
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
  await mapClick(one,64,'left',battleZ);
  await one.waitForTimeout(1300);
  await one.screenshot({path:run+'/approach.png'});
  if(armor) {
    await mapClick(one,69,'left',66);
    await one.waitForFunction(()=>document.querySelector('#time').textContent>='01:04');
    await one.screenshot({path:run+'/tanks.png'});
    await mapClick(one,64,'left');
  }
  await one.locator('#enemy').waitFor({state:'visible',timeout:16000});
  await one.mouse.move(640,400);
  if(rally) {
    await one.screenshot({path:run+'/deploy.png'});
    await one.locator('#rally').waitFor({state:'hidden',timeout:15000});
    assert.ok((await one.locator('#time').textContent())>=(front?'00:20':'00:35'));
  }
  // Attack-move stops at weapon range. Frame both firing positions.
  if(!raid && !engage) await one.mouse.wheel(0,native?-65:-560);
  await mapClick(one,native?(front?75:98):64,'left',raid?74.5:native?66:battleZ);
  await one.waitForTimeout(3300);
  await one.screenshot({path:run+'/duel.png'});
  await one.waitForTimeout(6300);
  await one.mouse.wheel(0,raid || engage || native?-35:-160);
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
    if(outposts) {
      await mapClick(one,75.5,'left');
      await one.mouse.move(640,400);
      await one.mouse.wheel(0,-65);
      await one.waitForFunction(()=>document.querySelector('#time').textContent>='02:57');
      await one.screenshot({path:run+'/outpost.png'});
      await mapClick(one,54,'left');
      await one.waitForFunction(()=>document.querySelector('#time').textContent>='03:08');
      await one.screenshot({path:run+'/sentry.png'});
      await one.mouse.wheel(0,65);
    } else if(watch) {
      await mapClick(one,14,'left',20);
      await one.mouse.move(640,400);
      await one.mouse.wheel(0,-820);
      await one.waitForTimeout(2000);
      await one.screenshot({path:run+'/watchtower.png'});
      await one.mouse.wheel(0,820);
    }
    if(front && !outposts) {
      await one.mouse.move(640,400);
      for(let i=0;i<6;i++) await one.mouse.wheel(0,300);
      await one.waitForTimeout(1600);
      await one.screenshot({path:run+'/front.png'});
      for(let i=0;i<6;i++) await one.mouse.wheel(0,-300);
    }
    await mapClick(one,native?(front?75:98):64,'left',native?66:battleZ);
    await one.mouse.wheel(0,-290);
  }
  await one.mouse.wheel(0,210);
  await Promise.all(pages.map(p=>p.locator('#result').waitFor({state:'visible',timeout:60000})));
  assert.deepEqual(await Promise.all(pages.map(p=>p.locator('#result strong').textContent())),solo?['Victory']:outposts?['Defeat','Victory']:['Victory','Defeat']);
  await one.screenshot({path:run+(outposts?'/defeat.png':'/victory.png')});
  if(!solo) await two.screenshot({path:run+(outposts?'/victory.png':'/defeat.png')});
  await one.waitForTimeout(1800);
  const video=one.video();
  await Promise.all(pages.map(page=>page.context().close()));
  console.log(await video.path());
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  assert.deepEqual(errors,[]);
  const report=JSON.parse(await readFile(run+'/report.json','utf8'));
  if(march) assert.equal(report.map,front?'marchfront':'march');
  if(rally) assert.equal(report.map,front?'rallyfront':'rally');
  assert.equal(report.commands,raid?8:armor?7:native?1:2);
  if(engage || raid) {
    for(const side of ['offer','answer'].slice(0,pages.length)) {
      const commands=(await readFile(run+'/'+side+'/view.jsonl','utf8')).trim().split('\n')
        .flatMap(line=>JSON.parse(line).cmds??[]);
      const opening=raid?[['BuildMobile',1],['BuildFactory',0],['Move',1]]:[];
      assert.deepEqual(commands.map(c=>[c.type,c.clear]),[...opening,['AggressiveMove',1]]);
    }
  }
  assert.equal(report.bots??0,front?14:teams?2:0);
  if(easy && teams) {
    assert.equal(report.personality,'easy');
    assert.deepEqual(report.seeds,[841,841]);
  }
  assert.equal(report.winner,outposts?2:1);
  if(outposts) {
    const views=(await readFile(run+'/offer/view.jsonl','utf8')).trim().split('\n').slice(1).map(JSON.parse);
    assert.ok(report.ticks>2000);
    for(const bp of ['ueb2101','uab2101']) {
      assert.ok(views.some(v=>v.contacts.some(u=>u[1]===bp && u[8]>0)));
    }
    const health=views.filter(v=>!v.end).map(v=>v.own[0]?.[5]);
    assert.ok(health.filter((hp,i)=>health[i-1]-hp===49).length>=20);
  } else if(watch) {
    const views=(await readFile(run+'/offer/view.jsonl','utf8')).trim().split('\n').slice(1).map(JSON.parse);
    assert.ok(report.ticks>2350);
    assert.ok(views.some(v=>v.contacts.some(u=>u[1]==='ueb2104')));
    assert.ok(views.some(v=>v.contacts.some(u=>u[1]==='uel0201')));
  }
  if(armor) {
    assert.deepEqual(report.pilots[2].decisions.map(d=>d.reason),
      ['base','reinforce','reinforce','sortie','sortie','advance']);
    const frames=(await readFile(run+'/offer/view.jsonl','utf8')).trim().split('\n').slice(1).map(JSON.parse);
    assert.ok(frames.some(view=>view.contacts.some(c=>c[1]==='ual0201')));
    const enemy=frames.findIndex(view=>view.contacts.some(c=>c[1]==='ual0001'));
    const hit=frames.findIndex(view=>view.own.some(u=>u[5]<u[6]));
    assert.ok(hit>0 && hit<enemy);
  } else if(native) {
    assert.equal(report.native_ai,front?15:teams?3:1);
    assert.equal(report.opponent,opponent);
    if(reverse) {
      assert.deepEqual(report.factions,[2,1]);
      assert.deepEqual(report.seeds,[571,571]);
      const orders=(await readFile(run+'/offer/view.jsonl','utf8')).trim().split('\n')
        .flatMap(line=>JSON.parse(line).cmds??[]);
      assert.deepEqual(orders.map(c=>c.target.ground),[[77.5,0,64.5]]);
      console.log('Aeon assault issued on beat',orders[0].b);
      const victories=new Map([
        [120,1540],[121,1550],[122,1545],[123,1545],[124,1545],[125,1566],
      ]);
      assert.equal(report.decided,victories.get(orders[0].b));
    } else if(breach) {
      const orders=(await readFile(run+'/offer/view.jsonl','utf8')).trim().split('\n')
        .flatMap(line=>JSON.parse(line).cmds??[]);
      assert.deepEqual(orders.map(c=>c.target.ground),[[78.5,0,64.5]]);
      if(late) {
        const victories=new Map([
          [115,1424],[116,1435],[117,1429],[118,1429],[119,1429],[120,1429],
          [121,1440],[122,1434],[123,1434],[124,1434],[125,1444],[126,1445],
        ]);
        if(stagger) assert.ok(orders[0].b>=119);
        console.log('Assault issued on beat',orders[0].b);
        assert.equal(report.decided,victories.get(orders[0].b));
      } else assert.equal(report.decided,1370);
    }
    assert.equal(report.pilots,undefined);
    const frames=(await readFile(run+'/answer/view.jsonl','utf8')).trim().split('\n').slice(1).map(JSON.parse);
    const project=reverse?'ueb1101':'uab0101';
    assert.ok(frames.some(v=>v.own.some(u=>u[1]===project && u[7]>0)));
    assert.ok(frames.every(v=>!v.cmds.length));
  } else if(solo) assert.equal(report.pilots[2].decisions[0].reason,'advance');
  assert.equal(report.ticks,report.decided+2);
  assert.equal(report.ended,true);
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
