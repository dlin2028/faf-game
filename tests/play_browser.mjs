// Exercise real native peers and a private browser window for each command source.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {chromium} from 'playwright-core';

const pair = process.argv[2] ?? 'ii';
const browser = await chromium.launch({
  channel:'chrome', headless:true,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']
});
const recon = process.argv[3] === 'recon';
const industry = recon || process.argv[3] === 'industry';
const tactics = process.argv[3] === 'tactics';
const last = recon ? 820 : tactics ? 605 : industry ? 1120 : 490;
const child = spawn('python3',['-u','tools/play.py','--pair',pair,'--no-open','--last',String(last),'--pace',tactics?'36':industry?'40':'65'],
                    {stdio:['ignore','pipe','inherit']});
const done = once(child,'close');
const lines = createInterface({input:child.stdout})[Symbol.asyncIterator]();
try {
  const {value:run} = await lines.next();
  assert.ok(run);
  console.log(run);
  const errors = [];
  const urls = [];
  for(let i=0;i<2;i++) urls.push((await lines.next()).value.split(' ').at(-1));
  const viewport = {width:1280,height:800};
  const pages = await Promise.all(urls.map(async (url,i)=>{
    const options = i ? {} : {recordVideo:{dir:run,size:viewport}};
    const page = await browser.newPage({viewport,...options});
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#link').textContent==='LIVE'
      && document.querySelector('#m').textContent==='650',null,{timeout:15000});
    assert.equal(await page.locator('#call').textContent(),'PILOT 0'+(i+1));
    return page;
  }));
  const [one,two] = pages;
  const coords = await Promise.all(pages.map(p=>p.locator('#coords').textContent()));
  await one.waitForTimeout(850);
  await one.screenshot({path:run+'/landing.png'});
  await one.waitForFunction(()=>document.querySelector('#time').textContent>='00:06');
  if(tactics || industry) {
    const both=fn=>Promise.all(pages.map(fn));
    const at=stamp=>both(p=>p.waitForFunction(time=>document.querySelector('#time').textContent>=time,
        stamp,{timeout:20000}));
    const target=async (page,x,z,button='left')=>{
      const area=await page.locator('#radar').boundingBox();
      await page.mouse.click(area.x+area.width*x/128,area.y+area.height*z/128,{button});
    };
    if(tactics) {
      await both((p,i)=>target(p,i?103.5:24.5,94.5,'right'));
      await at('00:09');
      await both(async(p,i)=>{
        await p.keyboard.down('Shift');
        await target(p,i?87.5:40.5,94.5,'right');
        await p.keyboard.up('Shift');
      });
      await at('00:12');
      await Promise.all([one.locator('#stop').click(),two.keyboard.press('x')]);
      await at('00:16');
      await both(async(p,i)=>{
        if(i) await p.keyboard.press('l');
        else await p.locator('#patrol').click();
        await target(p,i?92.5:35.5,74.5);
        await p.keyboard.down('Shift');
        await target(p,i?103.5:24.5,74.5);
        await p.keyboard.up('Shift');
        await p.keyboard.press('Escape');
        await p.mouse.move(640,400);
        await p.mouse.wheel(0,550);
        await target(p,i?98:30,74.5);
      });
      await at('00:28');
      await one.screenshot({path:run+'/patrol.png'});
      await at('00:45');
      await both(async(p,i)=>{
        if(i) await p.keyboard.press('g');
        else await p.locator('#engage').click();
        await target(p,i?103.5:24.5,64.5);
      });
      await at('00:50');
      await one.screenshot({path:run+'/engage.png'});
    } else {
      const work=kind=>both(p=>p.waitForFunction(name=>!document.querySelector('#work').hidden &&
          document.querySelector('#work span').textContent===name,kind,{timeout:4000}));
      await both(async (p,i)=>{
        await p.keyboard.press('f');
        await target(p,i?96.5:30.5,64.5);
      });
      await work('Foundry');
      await at('00:22');
      await one.screenshot({path:run+'/construction.png'});
      await at('00:41');
      if(recon) {
        await both(async(p,i)=>{
          await p.keyboard.press('Tab');
          assert.equal(await p.locator('#unitName').textContent(),'Foundry');
          if(i) await p.keyboard.press('k');
          else await p.locator('#kite').click();
        });
        await work('Kite');
        await at('00:53');
        await both(async(p,i)=>{
          await p.keyboard.press('Tab');
          assert.equal(await p.locator('#unitName').textContent(),'Kite');
          assert.ok(await p.locator('#build').isHidden());
          await target(p,i?78:50,45,'right');
        });
        await at('01:04');
        await one.keyboard.press('Tab');
        await one.keyboard.press('Tab');
        await one.keyboard.press('Tab');
        await one.mouse.move(640,400);
        await one.mouse.wheel(0,-400);
        await one.waitForTimeout(900);
        await one.screenshot({path:run+'/kite.png'});
        for(let i=0;i<5;i++) {
          await one.mouse.wheel(0,350);
          await one.waitForTimeout(120);
        }
        await one.waitForTimeout(900);
        await one.screenshot({path:run+'/radar.png'});
      } else {
        await both(async p=>{
          await p.keyboard.press('Tab');
          assert.equal(await p.locator('#unitName').textContent(),'Foundry');
          await p.locator('#fitter').click();
        });
        await work('Fitter');
        await at('00:50');
        await one.screenshot({path:run+'/foundry.png'});
        await at('01:00');
        await both(async (p,i)=>{
          await p.keyboard.press('Tab');
          assert.equal(await p.locator('#unitName').textContent(),'Fitter');
          await target(p,i?102:36,65,'right');
        });
        await at('01:09');
        await both(async (p,i)=>{
          await p.keyboard.press('b');
          await target(p,i?102.5:36.5,68.5);
        });
        await work('Dynamo');
        await at('01:20');
        await one.screenshot({path:run+'/fitter.png'});
        await both(p=>p.waitForFunction(()=>document.querySelector('#de').textContent==='+40',
          null,{timeout:14000}));
        await one.keyboard.press('Space');
        await one.mouse.move(640,400);
        await one.mouse.wheel(0,280);
        await one.mouse.wheel(0,165);
        await one.waitForTimeout(850);
        await one.screenshot({path:run+'/base.png'});
        await one.mouse.click(20,180);
        await one.mouse.click(747,419);
        assert.equal(await one.locator('#unitName').textContent(),'Foundry');
        await one.mouse.click(961,475);
        assert.equal(await one.locator('#unitName').textContent(),'Fitter');
        await one.mouse.click(549,350);
        assert.equal(await one.locator('#unitName').textContent(),'Marshal');
        assert.equal(await one.locator('#selection').isVisible(),true);
      }
    }
  } else {
    await one.locator('#build').click();
    await one.mouse.move(957,471);
    await one.waitForTimeout(300);
    await one.mouse.click(957,471);
    await two.keyboard.press('b');
    await two.mouse.click(431,358);
    await Promise.all(pages.map(p=>p.locator('#work').waitFor({state:'visible',timeout:5000})));
    await one.waitForTimeout(3900);
    await one.screenshot({path:run+'/foundation.png'});
    await Promise.all(pages.map(p=>p.waitForFunction(()=>document.querySelector('#de').textContent==='+40',
      null,{timeout:12000})));
    await one.waitForTimeout(800);
    await one.screenshot({path:run+'/dynamo.png'});
    await one.mouse.click(810,265,{button:'right'});
    await two.keyboard.press('m');
    await two.mouse.click(405,545);
    await Promise.all(pages.map((p,i)=>p.waitForFunction(start=>
      document.querySelector('#coords').textContent!==start,coords[i],{timeout:7500})));
    await one.waitForTimeout(550);
    await one.screenshot({path:run+'/move.png'});
    await two.screenshot({path:run+'/opponent.png'});
    await one.mouse.move(640,400);
    for(let i=0;i<7;i++) {
      await one.mouse.wheel(0,300);
      await one.waitForTimeout(110);
    }
    await one.waitForTimeout(1200);
    await one.screenshot({path:run+'/strategic.png'});
    await one.keyboard.press('Space');
    await one.waitForTimeout(1400);
    await one.mouse.click(470,300,{button:'right'});
    await one.waitForTimeout(2900);
  }
  for(const page of pages) assert.equal(await page.locator('#link').textContent(),'LIVE');
  const video = one.video();
  await Promise.all(pages.map(page=>page.context().close()));
  console.log(await video.path());
  assert.deepEqual(errors,[]);
  for await(const line of lines) console.log(line);
  assert.deepEqual(await done,[0,null]);
  const report = JSON.parse(await readFile(run+'/report.json','utf8'));
  assert.equal(report.ticks,last+1);
  assert.equal(report.commands,tactics?12:recon?6:industry?8:5);
  if(tactics) {
    for(const side of ['offer','answer']) {
      const rows=(await readFile(run+'/'+side+'/view.jsonl','utf8')).trim().split('\n')
        .map(line=>JSON.parse(line)).filter(row=>row.beat!==undefined);
      const orders=rows.flatMap(r=>r.cmds.map(c=>[c.type,c.clear]));
      assert.deepEqual(orders,[['Move',1],['Move',0],['Stop',1],['Patrol',1],['Patrol',0],['AggressiveMove',1]]);
      const point=t=>[rows[t].own[0][2],rows[t].own[0][4]];
      assert.ok(point(150)[1]>70 && point(150)[1]<78,'stop did not interrupt the first move');
      const start=point(0)[0];
      const excursion=t=>Math.abs(point(t)[0]-start);
      for(const [begin,end] of [[180,280],[310,420]]) {
        assert.ok(Math.max(...rows.slice(begin,end).map(r=>excursion(r.beat)))>7,'missing patrol pass');
      }
      assert.ok(Math.min(...rows.slice(260,320).map(r=>excursion(r.beat)))<4,'never turned back');
      assert.ok(point(600)[1]<69,'attack-move did not replace patrol');
    }
  }
  if(recon) {
    for(const side of ['offer','answer']) {
      const rows=(await readFile(run+'/'+side+'/view.jsonl','utf8')).trim().split('\n')
        .map(line=>JSON.parse(line)).filter(row=>row.beat!==undefined);
      const last=rows.at(-1);
      const [commander,plant,scout]=last.own;
      assert.deepEqual(rows.flatMap(r=>r.cmds.map(c=>[c.type,c.units,c.bp])),
        [['BuildMobile',[commander[0]],plant[1]],['BuildFactory',[plant[0]],scout[1]],['Move',[scout[0]],undefined]]);
      assert.equal(scout[1],commander[1].slice(0,3)+'0101');
      assert.equal(scout[7],1);
      assert.ok(Math.abs(scout[4]-45)<1.5);
      assert.ok(last.contacts.some(c=>c[1]===null && c[7]===1 && c[8]===null),'no unidentified radar return');
    }
  }
  assert.equal(report.differences,0);
  assert.deepEqual(report.desync_reports,[0,0]);
} finally {
  if(child.exitCode===null) child.kill('SIGINT');
  await browser.close();
}
