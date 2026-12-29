import assert from 'node:assert/strict'
import test from 'node:test'
import { checkLayerPaths } from '../tools/differential/candidate.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { compareEvents, commonDifference } from '../tools/differential/compare.mjs'
import { commonEvents } from '../tools/differential/observations.mjs'
import { activation } from '../tools/differential/report.mjs'

const screened=file=>table(new URL('../spec/reference/fixtures/'+file+'.tsv',import.meta.url))
const sonar=familyCases('sonar').map(generate)
const sensors=familyCases('sensors').map(generate)
const [water,radar]=[sensors[1].job,sensors[3].job]

test('T362 pins and idle receiver survive the T372 extension',()=>{
  assert.deepEqual(sonar.map(({job:j})=>[j.id,j.cap,j.digest]),
    screened('T362/pins').map(r=>[r.job,+r.cap,r.scriptSHA256]))
  assert.deepEqual(sonar.at(-1).job.orders,[])
  assert.deepEqual(sonar.at(-1).job.sites,[['xsb3202','-',104,'idle']])
  assert.deepEqual(sonar[0].job.orders.filter(([,x])=>x===144).map(([t,,op])=>[t,op]),
    [[12,'upgrade'],[48,'cancel'],[83,'upgrade']])
  assert.deepEqual([water.intel,water.layer,water.limits],['Sonar','Water',{urb3102:25,urb3202:24}])
  assert.deepEqual([radar.intel,radar.layer,radar.limits],['Radar','Land',{urb3201:11,urb3104:11}])
  assert.deepEqual(radar.orders.map(([t,x,op])=>[t,x,op]),[
    [12,64,'upgrade'],[12,112,'upgrade'],[37,64,'pause'],[37,112,'pause'],
    [52,64,'resume'],[52,112,'clear'],[62,160,'off'],[83,112,'upgrade'],[126,160,'on']])
  assert.throws(()=>generate({...radar,field:'beach'}))
  assert.throws(()=>generate({...water,group:'xsb3102'}))
  assert.throws(()=>generate({...water,probe:1}))
})

test('Only the measured additional actions with both source models enter a matching pilot',()=>{
  const pilots=[
    [sonar,[
      ['/units/uab3202/uab3202_aopen.sca',34820,'86c393d0ce83a247a535c949a61044edb51298383066e338ccd5edd0b9f7c721'],
      ['/units/xsb3102/xsb3102_aupgrade.sca',8016,'38834655feaf8c3e758a47a1c63f7b2e88fe6dd0560536215ac83afb02fbdffb']]],
    [sensors,screened('T372/generated').filter(r=>r.layer==='actions' && r.path.endsWith('.sca'))
      .map((r,i)=>[r.path,[74548,126524][i],r.sha256])],
  ]
  for(const [jobs,actions] of pilots){
    const models=actions.map(([name])=>[name.replace(/_a(open|upgrade)\.sca$/,'_lod0.scm')])
    const installed=new Set(models.map(([path])=>'content'+path))
    const files=[...models,...actions]
    const other=jobs===sonar?sensors:sonar
    checkLayerPaths(files,installed,jobs)
    checkLayerPaths(models,installed,[generate(familyCases('sink')[0])])
    for(const batch of [[],other,[...jobs,...other],[generate(familyCases('sink')[0])]])
      assert.throws(()=>checkLayerPaths(files,installed,batch))
    for(const bad of [files.slice(1),files.slice(0,-1),[...files,['/units/extra.sca']],
      files.with(-1,actions[1].with(1,0)),files.with(-1,actions[1].with(2,'f'.repeat(64)))])
      assert.throws(()=>checkLayerPaths(bad,installed,jobs))
    assert.throws(()=>checkLayerPaths(files,new Set(),jobs))
  }
})

// Sparse synthetic work samples. Keep the full grant and bank schedules.
function scenario(job) {
  const rows=[]
  const add=(t,...v)=>rows.push({tick:String(t),marker:v.join('|')})
  const target=job.sites[0][1]
  function sample(t,n,id,focus=-1,made=-1,enabled=true) {
    const work=focus!==-1
    if([12,37,48,52,62,83,126,1598].includes(t)) add(t,'progress',n,id,1,focus,made)
    add(t,'work',n,id,1,focus,made,1,work && t>=38 && t<=52,work,false,job.layer)
    if(work && !(n===2 && t===84)) add(t,'clock',n,'ready',made,1,made,0)
    else add(t,'clock',n,work?'unavailable':'absent',-1,-1,-1,-1)
    add(t,'queue',n,0,-1,'-',false,false)
    add(t,job.intel.toLowerCase(),n,enabled,40)
    add(t,'pose',n,0,1,2,1,0,0,0)
    for(let slot=0;slot<=job.limits[id];slot++)add(t,'point',n,slot,0,1,2,0,0,1)
  }
  for(const [i,[id,,x]] of job.sites.entries())add(5,'spawn',i+1,id,1,x,job.y,job.z)
  for(let t=5;t<=1598;t++){
    if(t===5 || t%20===0)add(t,'grant',1000,t===5?1000000:0)
    add(t,'bank',1000,1000000,0,0,0,0)
    if(t===13 || t>=37 && t<=52){
      sample(t,1,job.group,4,t===13?0.1:0.2)
      sample(t,2,job.group,5,t===13?0.1:0.2)
    }
    if(t===53 || t===126)sample(t,1,job.group,4,t===53?0.3:0.4)
    if(t>=62 && t<=83)sample(t,2,job.group)
    if(t===84 || t===126)sample(t,2,job.group,6,t===84?0.1:0.2)
    if([62,63,126,167,1598].includes(t))sample(t,3,job.group,-1,-1,t===62 || t>=167)
    if(t===37 || t===1598){
      sample(t,4,target)
      sample(t,t===37?5:6,target)
    }
    for(const [tick,x,op,to] of job.orders)if(t===tick)add(t,'order',1+job.sites.findIndex(s=>s[2]===x),x,op,to)
  }
  add(1599,'end')
  return rows
}

test('A held upgrade, discarded animator, new focus and delayed intel restoration are distinct observations',()=>{
  const left=scenario(radar)
  const change=(tick,before,after)=>left.map(r=>+r.tick===tick && r.marker.startsWith(before)
    ? {...r,marker:r.marker.replace(before,after)} : r)
  const ordinary=commonEvents(radar,left)
  assert.equal(commonDifference(radar,ordinary,left),null)
  const clean=compareEvents(sensors[2].job,ordinary,ordinary)
  assert(clean.sonar.routes.slice(0,2).every(r=>r.finished))
  const right=change(52,'point|2|11|0|1|','point|2|11|0|2|')
  const events=compareEvents(radar,left,right)
  const [pause,retry,idle]=events.sonar.routes
  assert.deepEqual([pause.confirmed,pause.heldSamples,retry.confirmed,retry.heldSamples],[true,15,true,15])
  assert.deepEqual([retry.first,retry.final,retry.unavailable],['5','6',[84]])
  assert.deepEqual(idle.toggle,{before:true,off:63,on:167})
  assert.equal(events.sonar.draws,'unobserved')
  const {tick,field,id,slot,input}=events.first
  assert.deepEqual([tick,field,id,slot,input.role,input.order],[52,'y','urb3201',11,'retry',[37,112,'pause','urb3104']])
  assert.equal(activation({job:radar,events}).find(a=>a.scope==='numeric slot 11').state,'different')
  const drift=change(40,'clock|1|ready|0.2','clock|1|ready|0.3')
  assert(!compareEvents(radar,drift,drift).sonar.routes[0].confirmed)
  const stuck=change(63,'radar|3|false','radar|3|true').map(r=>+r.tick===126 && r.marker==='radar|3|false|40'
    ? {...r,marker:'radar|3|true|40'}:r)
  const acts=activation({job:radar,events:compareEvents(radar,stuck,stuck)})
  assert.equal(acts.find(a=>a.scope.includes('disable')).state,'unobserved')
  for(const bad of [change(84,'clock|2|unavailable|-1','clock|2|unavailable|0'),
    change(52,'point|2|11|','point|2|10|'),change(52,'order|2|112|clear','order|2|112|resume'),
    left.filter(r=>!(r.tick==='5'&&r.marker.startsWith('bank|')))])
    assert.throws(()=>compareEvents(radar,bad,bad))
})
