import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const rows = file=>table(new URL('../spec/reference/fixtures/T325/'+file+'.tsv',import.meta.url))
const pins = rows('pins')
const trials = familyCases('shield').map(options=>generate(options).job)
const expand = words=>words.split(' ').map(word=>Buffer.from(word,'hex').readFloatBE())

test('T325 regenerates all four reviewed scripts and rejects unmeasured fields',()=>{
  assert.deepEqual(trials.map(j=>[j.id,j.digest]),pins.map(p=>[p.case,p.scriptSHA256]))
  assert.equal(new Set(pins.map(p=>p.nativeRecordingSHA256)).size,4)
  for(const options of [{enabled:0},{probe:'off'},{field:'slope'}])
    assert.throws(()=>generate({...trials[0],...options}))
})

// Expand the screened change points independently of the reference validator.
function observations(job) {
  const pick = name=>rows(name).filter(r=>r.case===job.id.slice(0,-1)+'p')
  const timeline=pick('timeline'), poses=pick('poses'), shots=pick('shots')
  const result=[]
  for(let t=5;t<job.cap;t++){
    const put = (...args)=>result.push({tick:String(t),marker:args.join('|')})
    if(t===job.cap-1){put('end');break}
    if(t===5){
      put('spawn',1,'ual0301',1,96,16,96,2)
      put('spawn',1048577,'uel0303',2,125,16,96,1)
      put('spawn',1048578,'ueb1201',2,176,16,72,1)
    }
    if(t===30) put('toggle',1048577,job.enabled)
    if(t===60) put('spawn',2,'urb3101',1,64,16,96,1)
    if(t===126) put('hold',1,1)
    const s=timeline.findLast(r=>+r.tick<=t)
    const status=[1048577,s.hull,s.shield,s.active,s.enabled,s.energy,s.usage]
    if([24,35,59,100,140,200,297].includes(t)) put('checkpoint',...status)
    if(!job.probe) continue
    put('contact',1048577,s.radar,s.contact,s.visible,s.selected)
    put('shield',...status)
    const shot=shots.find(r=>+r.tick===t)
    if(!shot) continue
    const points=poses.filter(r=>+r.tick===t)
    put('pose',shot.serial,points[0].actor,...expand(points[0].bodyXYZ_WXYZ))
    for(const p of points) put('point',p.serial,p.slot,...expand(p.pointXYZ),...expand(p.direction))
    put('launch',shot.serial,shot.weapon,shot.selector,0,shot.target)
    put('birth',shot.serial,shot.weapon,shot.selector,shot.projectile,...expand(shot.worldXYZ_WXYZ),...expand(shot.velocity))
  }
  return result
}

for(const enabled of [true,false]){
  const [plain,probe]=trials.filter(j=>j.enabled===enabled)
  test(probe.id+' preserves ordinary checks, acquisition, all seven launches and hull loss',()=>{
    const clean=observations(plain), observed=observations(probe)
    assert.equal(clean.length,14)
    assert.equal(observed.length,665)
    assert.equal(commonDifference(plain,clean,observed),null)
    const ordinary = compareEvents(plain,clean,clean)
    assert(!activation({job:plain,events:ordinary}).some(r=>r.mechanic==='intel'))
    const events = compareEvents(probe,observed,observed)
    assert.equal(events.different,0)
    assert.equal(events.byStage.contact.rows,294)
    assert.equal(events.points['ual0301/19'].rows,7)
    assert.equal(events.byStage.birth.rows,7)
    assert(activation({job:probe,events}).some(r=>r.id==='urb3101' && r.mechanic==='intel' && r.state==='matched'))
  })
}

test('T325 first difference names the affected sensor, shield or weapon input',()=>{
  const job=trials[1], ref=observations(job)
  for(const [t,stage,column,field,id] of [
    [61,'contact',3,'contact','uel0303'],[100,'shield',3,'shield','uel0303'],
    [127,'birth',6,'y','ual0301'],[221,'shield',4,'active','uel0303']
  ]){
    const i=ref.findIndex(r=>+r.tick===t && r.marker.startsWith(stage+'|'))
    const fields=ref[i].marker.split('|')
    fields[column]=fields[column]==='true'?'false':'-1'
    const other=ref.with(i,{...ref[i],marker:fields.join('|')})
    assert.throws(()=>compareEvents(job,other,other))
    const result=compareEvents(job,ref,other)
    assert.equal(result.different,1)
    const d=result.first
    assert.deepEqual([d.tick,d.stage,d.field,d.id],[t,stage,field,id])
    if(stage==='birth') assert.deepEqual([d.input.selected,d.input.selector,d.slot],['1048577','Arm_Left_Muzzle',19])
  }
  assert.throws(()=>compareEvents(job,ref.slice(0,-1),ref))
  assert.throws(()=>compareEvents(job,ref,ref.slice(0,-1)))
})
