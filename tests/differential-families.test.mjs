import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, standard } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'
import { perturb, sensitivity } from '../tools/differential/sensitivity.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'

const jobs = [...familyCases('arms'),...familyCases('sink')].map(o=>generate(o).job)
const [build,arms,crash,drop,kill,ship] = jobs
test('T312 and T315 stay separate from the sixteen original jobs and reproduce the reviewed scripts',()=>{
  assert.equal(standard.length,16)
  assert.deepEqual(jobs.map(j=>j.id),['arms-ual0301-a','arms-ual0301-p','sink-drop-a','sink-drop-p','sink-ship-a','sink-ship-p'])
  assert.deepEqual(jobs.map(j=>j.digest),[
    '5bd95f3beac11d785ab3069928b14e9a196b0f1f5b032740952b486f90dc2ba3',
    '00de680927ca6f889d52289eb02b9b32ec00ebedbe0457afe0ef4a8062142f4c',
    'c460ee7d185aa4e94c3e8f8e49ed8a6d2461f282fe36a210b50c45619c967d90',
    'c87870f45e9e7ec9ac1f1d8bbcc69cf97dc019ecce1a984ed3ed8f3604c52606',
    '1e82dbfc7a1824f265260ce147a7e4610c485b2836e1bdbe7ad71704ee7773a5',
    '4602800dc885eca2595e70a2ef6dbacfd452c820f2fd53b16f53f3a441cb07e9'
  ])
  assert.throws(()=>familyCases('unknown'))
  assert.throws(()=>generate({...drop,subject:'unknown'}))
  assert.throws(()=>generate({...arms,field:'slope'}))
})

// Synthetic marker values exercise the parser without shipping a capture.
const row = (tick,marker)=>({tick:String(tick),marker})
const edit = (rows,index,marker)=>rows.with(index,row(rows[index].tick,marker))
function armMarkers(probe) {
  const rows = [row(5,'spawn|1|ual0301|1|100|16|96'),row(5,'spawn|2|urb1201|1|56|16|88')]
  let n=0
  for (let t=5;t<149;t++) {
    if (t===10) rows.push(row(t,'build|1|uab1101|104|16|96|true|true'))
    if (t===25) rows.push(row(t,'progress|3|uab1101|0.4|true'))
    if (t===70) rows.push(row(t,'progress|3|uab1101|1|false'))
    if (t===75) rows.push(row(t,'spawn|1048577|xel0305|2|114|16|112'),row(t,'health|1048577|10'))
    if (t===147) rows.push(row(t,'health|1048577|1'))
    if (!probe) continue
    const pose = name=>{
      rows.push(row(t,'pose|'+(++n)+'|'+name+'|1|0|0|0|1|0|0|0|'+(t===25?'true|3':'false|-1')))
      for (const slot of arms.route) rows.push(row(t,'point|'+n+'|'+slot+'|0|1|0|0|0|1'))
    }
    pose('sample')
    if (t>=85 && t%10===5) {
      pose('launch')
      rows.push(row(t,'launch|'+n+'|1|Arm_Left_Muzzle|0'),row(t,'birth|'+n+'|1|Arm_Left_Muzzle|9|0|1|0|1|0|0|0|0|0|0'))
    }
  }
  return [...rows,row(149,'end')]
}

test('T312 checks actual launches, focus and birth positions separately from arm samples',()=>{
  const clean=armMarkers(false), probe=armMarkers(true)
  assert.equal(commonDifference(build,clean,probe),null)
  assert.equal(compareEvents(build,clean,clean).different,0)
  const birth=probe.findIndex(r=>r.marker.startsWith('birth|'))
  const changed=edit(probe,birth,probe[birth].marker.replace('|9|0|1|','|9|0|1.125|'))
  assert.throws(()=>compareEvents(arms,changed,changed))
  const events=compareEvents(arms,probe,changed)
  assert.equal(events.points['ual0301/19'].rows,151)
  assert.equal(events.byStage.birth.rows,7)
  const {tick,field,slot,entity,id,projectile,input}=events.first
  assert.deepEqual([tick,field,slot,entity,id,projectile],[85,'y',19,'1','ual0301','9'])
  assert.equal(input.selector,'Arm_Left_Muzzle')
  assert.equal(activation({job:arms,events}).find(x=>x.stage==='birth').state,'different')
  assert(!activation({job:arms,events}).some(x=>x.mechanic==='targeting'))
  assert.throws(()=>compareEvents(arms,probe.toSpliced(4,1),probe))
  const missing=compareEvents(arms,probe,probe.toSpliced(birth,1))
  assert.equal(missing.first.field,'tick')
})

test('UAL0301 sensitivity records a slot 19 observation separately from projectile and live results',()=>{
  const unit='/units/ual0301/ual0301_lod0.scm'
  const {bytes}=simulationFrames('sim-89')
  const data=bytes(unit), source=Buffer.from(data)
  const {value:before,replacement:after}=perturb(data,19)
  assert.equal(after,Math.fround(before+0.125))
  assert.deepEqual(data,source)
  const rows=armMarkers(true)
  const control={job:arms,events:compareEvents(arms,rows,rows),overlay:null,live:true,candidate:'a',manifest:'b',replay:'c'}
  const change={unit,before,after,slot:19,control:null,digest:'d'}
  const i=rows.findIndex(r=>r.marker.startsWith('point|1|19|'))
  const events=compareEvents(arms,rows,edit(rows,i,'point|1|19|0|1.125|0|0|0|1'))
  const streams=Object.fromEntries(['state','checks','entries','views'].map(k=>[k,{live:{different:0}}]))
  const variant={...control,overlay:'d',streams,events,reads:{candidate:[{path:unit,provider:'diagnostic'}]}}
  const score=sensitivity(control,variant,change)
  assert.equal(score.state,'detected')
  assert.equal(score.slotSamples.first.slot,19)
  assert.equal(score.slotSamples.first.input.phase,'sample')
  assert.equal(score.births.different,0)
  assert.equal(score.firstLive,null)
  assert.equal(sensitivity({...control,events},variant,change).state,'control-failed')
})

function sinkMarkers(job) {
  const drop=job.subject==='drop'
  const t=drop?265:11
  const rows=drop ? [row(5,'spawn|1|ura0104|Air|112|25|108'),row(5,'spawn|2|url0107|Land|112|16|112'),
    row(10,'load|2|1'),row(50,'attach|2|Right_Attachpoint05'),row(100,'move|1|1|112|12|204'),
    row(250,'kill|1|Water|112|16|209|1|12|4'),row(250,'detach|2|Right_Attachpoint05')] :
    [row(5,'spawn|1|ues0202|Water|112|12|192|12|4'),row(10,'kill|1|Water|112|12|192')]
  if (job.probe) {
    rows.push(row(t,'stage|'+(drop?'StartSinking':'SeabedWatcher')+'|0|0'))
    if (drop) rows.push(row(t,'projectile|0|9|0|12|0|1|0|0|0|0'))
    rows.push(row(t,'stage|SinkDestructionEffects|0|0'))
    const count=drop?50:16
    for (let i=1;i<count;i++) rows.push(row(t,'random|'+i+'|GetRandomFloat|0|1|0.5'))
    rows.push(row(t,'random|'+count+'|GetRandomInt|0|13|6'))
    for (let i=1;i<=(drop?5:219);i++) {
      const slot=i===1?6:0
      rows.push(row(t,'read|'+i+'|'+slot+'|0|12|0|'+count),row(t,'pose|'+i+'|0|12|0|1|0|0|0|0.25|1|1'))
      for (const n of (i===1 ? drop ? [0,1,6] : [0,6] : [0])) rows.push(row(t,'point|'+i+'|'+n+'|0|12|0|0|0|1'))
      if (i<=4) rows.push(row(t,'offset|'+i+'|0|0|0|'+count))
    }
    if (!drop) rows.push(row(226,'stage|CreateWreckage|219|16'))
  }
  return [...rows,drop?row(429,'present|2'):row(228,'gone|1'),row(job.cap-1,'end')]
}

test('T315 retains removal and still-present outcomes, including the same-tick event order',()=>{
  for (const [ordinary,probe] of [[kill,ship],[crash,drop]]) {
    const a=sinkMarkers(ordinary), b=sinkMarkers(probe)
    assert.equal(compareEvents(ordinary,a,a).different,0)
    const events=compareEvents(probe,b,b)
    assert.equal(events.different,0)
    assert.equal(commonDifference(ordinary,a,b),null)
    assert.equal(commonDifference(ordinary,a,b.toSpliced(-2,1)).stage,probe===drop?'present':'gone')
    assert.equal(events.reads[probe.unit+'/6'].rows,1)
    assert.equal(events.points[probe.unit+'/0'].rows,events.byStage.read.rows)
    assert.equal(events.reads[probe.unit+'/0'].rows,events.byStage.read.rows-1)
    const exercises=activation({job:probe,events})
    assert.equal(exercises.some(x=>x.mechanic==='destruction'),probe===ship)
    assert(!exercises.some(x=>x.stage==='random'))
    assert.throws(()=>compareEvents(probe,b.toSpliced(b.findIndex(r=>r.marker.startsWith('point|')),1),b))
  }
  const a=sinkMarkers(crash),b=sinkMarkers(drop)
  const swap=b.with(5,b[6]).with(6,b[5])
  assert.equal(commonDifference(crash,a,swap).field,'stage')
  assert.throws(()=>compareEvents(drop,swap,b))
  assert.equal(commonDifference(crash,a,edit(b,5,b[5].marker.replace('|1|12|4','|0|12|4'))).field,'cargo')
})

test('T315 identifies global helper returns, adjacent slot choices, clocks and ordered input values',()=>{
  const rows=sinkMarkers(drop)
  function first(prefix,replacement) {
    const i=rows.findIndex(r=>r.marker.startsWith(prefix))
    return compareEvents(drop,rows,edit(rows,i,replacement)).first
  }
  const helper=first('random|1|','random|1|GetRandomFloat|0|1|0.6')
  assert.equal(helper.entity,undefined)
  assert.equal(helper.field,'value')
  assert.equal(helper.input.helper,'GetRandomFloat')
  const choice=first('random|50|','random|50|GetRandomInt|0|13|4')
  assert.deepEqual([choice.tick,choice.slot,choice.entity,choice.id],[265,6,'2','url0107'])
  const read=first('read|1|','read|1|6|0|11|0|50')
  assert.deepEqual([read.field,read.input.helper,read.input.draw],['y','GetRandomInt',50])
  assert.equal(read.input.seconds,'0.25')
  assert.equal(first('pose|1|','pose|1|0|12|0|1|0|0|0|0.5|1|1').field,'seconds')
  assert.equal(first('projectile|','projectile|0|9|0|12|0|1|0|0|-0|0').field,'qz')
  assert.equal(first('stage|','stage|SinkDestructionEffects|0|0').field,'callback')
  assert.throws(()=>compareEvents(drop,edit(rows,10,'random|2|GetRandomFloat|0|1|0.5'),rows))
})

test('T315 derives the side of the waterline only for correlated observations and keeps floor contact open',()=>{
  const rows=sinkMarkers(drop)
  const i=rows.findIndex(r=>r.marker.startsWith('read|'))
  const changed=edit(rows,i,'read|1|6|0|12.25|0|50')
  const {samples,bottomContact}=compareEvents(drop,rows,changed).waterline
  assert.equal(samples.length,1)
  assert.equal(samples[0].reference.derivedSide,'submerged')
  assert.equal(samples[0].candidate.derivedDepth,-0.25)
  assert.equal(samples[0].state,'different')
  assert.equal(bottomContact,'unobserved')
  const unpaired=edit(rows,i-1,'random|50|GetRandomInt|0|13|5')
  assert.equal(compareEvents(drop,rows,unpaired).waterline.samples[0].state,'unobserved')
})
