import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { generate, familyCases } from '../tools/differential/cases.mjs'
import { compareEvents } from '../tools/differential/compare.mjs'
import { activation, family } from '../tools/differential/report.mjs'
import { table } from '../tools/differential/tables.mjs'
import { readRelease } from './helpers/release.mjs'

const rows = (n,k) => table(new URL('../spec/reference/fixtures/T'+n+'/'+k+'.tsv', import.meta.url))
const sum = (list,k) => list.reduce((a,b) => a+Number(b[k]),0)
const stamp = list => hash('sha256','tick\tmarker\n'+list.map(t => t.tick+'\t'+t.marker+'\n').join(''))
const {traces,tables} = readRelease(691)
const cases = familyCases('releaseBuild').map(generate)
const refs = rows(691,'reference')

test('T691 reproduces both orders, observed releases, ordered markers and scheduled checks', () => {
  assert.deepEqual(cases.map(t => t.job.id),refs.map(r => r.id))
  assert.equal(new Set(cases.map(t => family(t.job))).size,2)
  assert.deepEqual(['states','checks','stored','views','entries','markers','extraFaults'].map(k => sum(refs,k)),
    [1524,32,32,1524,49572,5188,0])
  for (const [i,{job,script}] of cases.entries()) {
    const {id} = job, samples = traces.get(id), ref = refs[i]
    assert.deepEqual([job.digest,stamp(samples),samples.length],[ref.scriptSHA256,ref.eventsSHA256,+ref.markers])
    if (i<2) assert.equal(script.replace('t==detached+1 then','t==detached+13 then'),cases[i+2].script)
    const checks = rows(691,'checks').filter(t => t.id===id)
    assert.deepEqual(checks.map(t => +t.beat),[0,50,100,150,200,250,300,350])
    assert(checks.every(t => t.stored===t.computed))
    const events = compareEvents(job,samples,samples)
    const s = events.releaseBuild
    assert.equal(events.different,0)
    assert.deepEqual([s.detached,s.order,s.issued,s.product,s.growth,s.complete,s.advances],
      i<2 ? [252,253,true,256,258,280,22] : [252,265,true,268,270,292,22])
    const a = rows(691,'construction')[i]
    assert.deepEqual([+a.detach,+a.order,+a.firstProduct,+a.firstProgress,+a.complete,+a.attributed],
      [s.detached,s.order,s.product,s.growth,s.complete,s.advances])
    assert.deepEqual([s.effects,s.sources,s.requests,s.poses], job.probe ? [1,1,6,241] : [0,0,0,0])
    if (job.probe) assert.deepEqual(activation({job,events}),[])
    const exercises = activation({job,events},true)
    assert(exercises.every(t => t.state==='matched'))
    assert.equal(exercises.filter(t => t.stage==='point').length,job.probe ? 6 : 0)
  }
  assert(rows(691,'tails').every(t => t.firstBeat==='-' || +t.firstBeat>380))
})

test('T691 distinguishes folded and released build sources and the ambiguous foot phase', () => {
  const legs = rows(691,'foot-requests')
  assert.equal(legs.length,12)
  assert(legs.every(t => t.tick==='257' && t.measuredXYZ===t.calculatedXYZ && t.xyzMatch==='true'))
  assert.equal(tables.stages.filter(t => t.status==='body-inferred').length,12)
  const origins = tables.stages.filter(t => t.phase==='effect' && t.slot==='18')
  assert.deepEqual(origins.map(t => [+t.tick,+t.group,+t.frame]),[[256,83,80],[268,84,16]])
  for (const r of origins) {
    const requests = rows(691,'operations').filter(t => t.id===r.id && t.operation==='request')
    const at = requests.filter(t => t.tick===r.tick).map(t => t.arguments.split('|'))
    const point = tables.points.find(p => p.id===r.id && p.sequence===r.sequence && p.slot==='18')
    assert.equal(at.length,4)
    for (const [i,args] of at.entries()) {
      assert.deepEqual(args,['2',r.sequence,i?'AttachBeamEntityToEntity':'CreateAttachedEmitter','Arm_Right_Build',
        point.x,point.y,point.z,i?'3':'-1',i?'-1':'-'])
    }
    for (const slot of ['9','10']) {
      const samples = legs.filter(t => t.id===r.id && t.slot===slot)
      assert.deepEqual(samples.map(t => t.group),['83','84','84'])
      assert.equal(new Set(samples.map(t => t.measuredXYZ)).size,1)
    }
  }
})

test('T691 rejects bad actors, a substituted order and misleading position-only matches', () => {
  const {job} = cases[1], data = traces.get(job.id)
  const edit = (match,index,value) => {
    const result = structuredClone(data)
    const row = result.find(t => t.marker.startsWith(match))
    const fields = row.marker.split('|')
    assert.notEqual(fields[index],value)
    fields[index]=value
    row.marker=fields.join('|')
    return result
  }
  for (const bad of [edit('detach|',1,'1'),edit('build|',3,'329'),edit('request|2|117|Attach',8,'1'),
    edit('point|2|1|6|',3,'7'), edit('source|',2,'116'),edit('work|',5,'2')])
    assert.throws(() => compareEvents(job,bad,data))
  const mutated = edit('point|2|1|6|',7,'0')
  const point = compareEvents(job,data,mutated)
  assert.deepEqual([point.first.tick,point.first.field,point.first.slot,point.first.entity,point.first.input.serial],
    [40,'fx',6,'2','1'])
  assert.equal(point.releaseBuild.poseFieldsOnly,true)
  const clock = compareEvents(job,data,edit('clock|',5,'0'))
  assert.equal(clock.releaseBuild.poseFieldsOnly,false)
  assert.equal(clock.first.field,'fraction')
  const wrong = edit('request|2|117|Attach',5,'0')
  const beam = wrong.find(t => t.marker.startsWith('request|2|117|Attach'))
  beam.marker=beam.marker.replace('|3|-1','|4|-1')
  assert.equal(compareEvents(job,data,wrong).releaseBuild.poseFieldsOnly,false)
})

function checkInterventions(arms, first, sources, installed, partial) {
  assert.equal(arms.length,3*sources.length)
  for (const [arm,total] of [['installed',installed],['arm',partial],['full',0]]) {
    const runs = arms.filter(r => r.arm===arm)
    assert.deepEqual(runs.map(t => t.id),sources.map(t => t.id))
    assert.equal(sum(runs,'different'),total)
    assert.equal(sum(first.filter(r => r.arm===arm),'rows'),total)
    for (const [i,t] of runs.entries()) {
      const r = sources[i]
      assert.deepEqual([t.live,t.reads,t.states,t.checks,t.entries,t.markers],['1','2',r.states,r.stored,r.entries,r.markers])
      assert.equal(t.eventsSHA256===r.eventsSHA256,+t.different===0)
    }
  }
  const feet = first.filter(t => t.arm==='arm')
  assert(feet.every(t => t.stage==='request' && t.firstTick==='257' && /^Leg_(Left|Right)_B03$/.test(t.key)))
}

test('T692 isolates build-arm motion from four landing emitter differences without live changes', () => {
  const first = rows(692,'first')
  checkInterventions(rows(692,'arms'),first,refs,2240,4)
  const baseline = first.filter(t => t.arm==='installed')
  assert.deepEqual(['point','clock','source','request'].map(stage => sum(baseline.filter(t => t.stage===stage),'rows')),
    [1984,242,2,12])
  assert(rows(692,'tails').every(t => +t.first>380))
})

test('T694 measures nine beam requests at advancing construction origins on three snapped keys', () => {
  const {traces,tables} = readRelease(694)
  const requests = rows(694,'requests'), consumers = rows(694,'consumers')
  const recordings = rows(694,'reference'), identities = rows(694,'identities')
  const families = familyCases('releaseTravel').map(generate)
  assert.deepEqual(families.map(t => t.job.delay),[3,3,5,5,7,7])
  assert.equal(new Set(families.map(t => family(t.job))).size,3)
  assert.deepEqual(['states','views','checks','stored','entries','markers','extraFaults'].map(k => sum(recordings,k)),
    [2286,2286,48,48,74382,7782,0])
  assert.equal(identities.length,10)
  for (const ref of [...refs,...recordings]) {
    const r = identities.find(t => t.id===ref.id)
    assert.deepEqual([r.scriptSHA256,r.replaySHA256,r.runnerSHA256],[ref.scriptSHA256,ref.replaySHA256,ref.runnerSHA256])
  }
  for (const [i,{job,script}] of families.entries()) {
    const {id,delay,probe} = job, ref = recordings[i], sample = traces.get(id)
    assert.deepEqual([id,job.digest,stamp(sample),sample.length],[ref.id,ref.scriptSHA256,ref.eventsSHA256,+ref.markers])
    assert.equal(script,cases[+probe].script.replace('t==detached+1 then','t==detached+'+delay+' then'))
    const checks = rows(694,'checks').filter(t => t.id===id)
    assert.deepEqual(checks.map(t => +t.beat),[0,50,100,150,200,250,300,350])
    assert(checks.every(t => t.stored===t.computed))
    const events = compareEvents(job,sample,sample), r = events.releaseBuild
    assert.deepEqual([events.different,r.detached,r.order,r.product,r.growth,r.complete,r.advances],
      [0,252,252+delay,255+delay,257+delay,279+delay,22])
    assert.equal(tables.work.find(w => w.id===id && +w.tick===r.product).layer,'Land')
  }
  assert.equal(tables.stages.filter(t => t.status==='body-inferred').length,18)
  assert.equal(requests.length,12)
  assert.equal(consumers.length,12)
  assert.equal(requests.filter(t => t.operation==='AttachBeamEntityToEntity').length,9)
  for (const [i,r] of requests.entries()) {
    const reader = consumers[i]
    const path = tables.stages.find(t => t.id===r.id && t.sequence===r.sequence && t.slot==='18')
    const frame = [3,9,15][Math.floor(i/4)]
    assert.equal(path.phase,'effect')
    assert.deepEqual([r.advancing,r.interpolated,r.rate,+r.sampledFrame,+path.group],['true','false','1',frame,84])
    assert(+r.seconds>0 && +r.seconds<+r.duration && +r.nextSeconds>+r.seconds)
    if (frame===3) assert.notEqual(r.priorDuration,r.duration)
    else assert(+r.priorSeconds<+r.seconds)
    assert(Math.abs(+r.frame-frame) < 0.00001)
    assert.deepEqual([r.tick,r.sequence,r.actor,r.selector,r.event],[path.tick,path.sequence,'2','Arm_Right_Build',reader.event])
    const log = traces.get(r.id)
    assert.equal(log[+r.event-1].marker,['request',r.actor,r.sequence,r.operation,r.selector,
      r.x,r.y,r.z,r.destination,r.target].join('|'))
    assert(log[+r.effectEvent-1].marker.startsWith('effect|2|'+r.sequence+'|3|uab1101|'))
    assert.equal(log[+r.sourceEvent-1].marker,['source',r.actor,r.sequence,'1',r.selector,r.x,r.y,r.z].join('|'))
    assert.deepEqual([r.destination,r.target],i%4 ? ['3','-1'] : ['-1','-'])
    assert.deepEqual([reader.beforeAimXYZ_WXYZ,reader.afterAimXYZ_WXYZ,reader.observedWorldXYZ,
      reader.reconstructedWorldWXYZ,reader.observedForward],
      [path.beforeAimXYZ_WXYZ,path.afterAimXYZ_WXYZ,path.worldXYZ,path.worldWXYZ,path.forward])
  }
  assert(rows(694,'tails').every(t => t.firstBeat==='-' || +t.firstBeat>380))
})

test('T694 separates the moving builder change from the two foot requests per diagnostic', () => {
  checkInterventions(rows(694,'arms'),rows(694,'first'),rows(694,'reference'),3366,6)
  assert(rows(694,'candidate-tails').every(t => +t.first>380))
})
