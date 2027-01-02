import assert from 'node:assert/strict'
import test from 'node:test'
import {familyCases,generate} from '../tools/differential/cases.mjs'
import {yardKind,matchSeed} from '../tools/differential/actor-lab.mjs'
import {commonDifference,compareEvents} from '../tools/differential/compare.mjs'
import {activation,family} from '../tools/differential/report.mjs'

const [ordinary,probe]=familyCases('helpers771').map(c=>generate(c).job)
function trace(job,{reuse=false,guard=false,wrong=false,flat=false,unconfirmed=false}={}){
  let t=5
  const rows=[],mark=(...p)=>rows.push({tick:String(t),marker:p.join('|')})
  const pose=(e,slots)=>{
    if(!job.probe)return
    mark('pose',e,102,37,202,1,0,0,0)
    mark('clock',e,false,0,0,'-','-','-','-','-','-')
    mark('move',e,'-','-','-','-')
    for(const n of slots)mark('point',e,n,102,37,202,0,0,1)
  }
  for(const [i,[u,x,z]]of job.spawns.entries())mark('spawn',i+1,i+1,u,1,'Land',x,37,z,i===0||i===2?56:0)
  for(;t<239;t++){
    const active=t>=85&&t<100||t>=107&&t<116
    const repair=(e,v,child=false)=>mark('work',e,active?v:-1,-1,active&&(!child||!guard),false,active?0.9:0,+active,active?(child?15:20):-1)
    const clear=(e,target)=>mark('work',e,target===5?5:-1,target,false,true,0,1,e===6?29:19)
    const hp=t<80?2500:t<85?2150:t<100?2150+(t-84)*10:t<107?2300:t<116?2300+(t-106)*20:2500
    if([80,100,104].includes(t))for(const n of [1,2])mark('order',n,t===100?'Clear':'Repair',2*n-1,2*n,t===80?2500:hp,hp,'issue')
    if(t===180)mark('order',3,'Reclaim',1,5,600,600,'issue')
    if(t===191&&job.probe&&!unconfirmed)mark('callback',5,'OnReclaimed',1,0)
    for(const [i,l] of job.spawns.entries()){
      const e=i+1
      if(e===5&&t>=191){mark('gone',5);continue}
      if(e===1&&t>=181&&t<191)clear(1,5)
      else if(e===1||e===3)repair(e,e+1)
      else mark('site',e,e!==5?hp:t<=180||flat?600:600-(t-180)*50,1,0)
      pose(e,l[3])
    }
    mark('helpers',1,3,2,0,false)
    mark('link',1,'pod',1,6,1,'uea0003',1,'Air',6,false,1,-1,-1,false,35)
    if(t===194)clear(6,99)
    else if(t>=183&&t<191)clear(6,wrong?99:5)
    else repair(6,2)
    pose(6,[0,1])
    mark('vacant',6,'anchor',1,'absent')
    if(t>=85&&t<118){
      mark('link',3,'bot',1,8,reuse&&t>=105?3:2,'ura0001o',1,'Air',8,false,-1,3,4,false,0.0001)
      repair(8,4,true)
      pose(8,[0,1])
    }else mark('vacant',3,'bot',1,'absent')
    for(const n of [2,3])mark('vacant',3,'bot',n,'absent')
    mark('bank',650,0.54,1,0,5000,1,10,0)
  }
  mark('end')
  return rows
}
function measure(options){
  const rows=trace(probe,options)
  return compareEvents(probe,rows,rows)
}

test('T771 pairs identical Yard orders and admits only verified helper work',()=>{
  assert.equal(family(ordinary),family(probe))
  for(const j of [ordinary,probe])assert.deepEqual([yardKind(j.id),matchSeed(j.id),j.cap],['yardHelpers',9821,240])
  assert.equal(commonDifference(probe,trace(ordinary),trace(probe)),null)
  const row={job:probe,events:measure()}
  assert.deepEqual(activation(row),[])
  assert.equal(activation(row,true).filter(x=>x.mechanic!=='attachment'&&x.state==='matched').length,5)
  const [pod,bot]=row.events.yardHelpers.children
  assert(bot.repair.interrupted&&pod.repair.interrupted)
  assert(!measure({guard:true}).yardHelpers.children[1].repair.finished)
  const swapped=measure({reuse:true}).yardHelpers.children.slice(1)
  assert.equal(swapped.length,2)
  assert(swapped.every(c=>!c.repair.interrupted))
})

test('T771 requires exact target HP loss and removal despite zero work readings',()=>{
  const {actors,children}=measure().yardHelpers
  assert.deepEqual([actors[0].reclaimTicks,actors[0].reclaimZeros],[10,10])
  const c=children[0].reclaim
  assert.deepEqual([c.first,c.last,c.ticks,c.zero,c.decrease,c.finished],[183,190,8,8,183,true])
  for(const mode of ['wrong','flat','unconfirmed'])assert(!measure({[mode]:true}).yardHelpers.children[0].reclaim.finished)
})

test('T771 rejects missing work readings or misassigned links, and reports a changed slot sign',()=>{
  const rows=trace(probe)
  function edit(t,prefix,fn){
    const i=rows.findIndex(r=>+r.tick===t&&r.marker.startsWith(prefix))
    assert(i>=0)
    const altered=rows.slice()
    if(fn)altered[i]={...rows[i],marker:fn(rows[i].marker)}
    else altered.splice(i,1)
    return altered
  }
  function reject(...args){
    const bad=edit(...args)
    assert.throws(()=>compareEvents(probe,bad,bad))
  }
  reject(184,'work|6|')
  reject(184,'work|6|',s=>s.replace('|0|1|29','|-|1|29'))
  reject(184,'work|6|',s=>s.replace('|0|1|29','||1|29'))
  reject(94,'link|3|bot',s=>s.replace('|-1|3|4|','|-1|1|4|'))
  reject(105,'point|1|19|')
  const changed=edit(94,'point|8|1|',s=>s.replace('|0|0|1','|-0|0|1'))
  const {first,different}=compareEvents(probe,rows,changed)
  assert.deepEqual([different,first.entity,first.slot,first.field,first.input.path],[1,'8',1,'fx',[0,1]])
})
