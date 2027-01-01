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
const {traces,tables} = readRelease(699)
const cases = familyCases('releaseSeraphim').map(generate)
const references = rows(699,'reference')

test('T706 keeps release pairs with the same delay on separate builders', () => {
  const jobs = ['releaseBuild','releaseTravel','releaseSeraphim']
    .flatMap(name => familyCases(name).map(c => generate(c).job))
  assert.equal(jobs.length,14)
  const groups = Map.groupBy(jobs,family)
  assert.equal(groups.size,7)
  for (const arms of groups.values()) {
    assert.deepEqual(arms.map(job => job.probe),[false,true])
    assert.equal(arms[0].id.slice(0,-1),arms[1].id.slice(0,-1))
  }
  for (const delay of [1,3]) {
    const a = jobs.filter(job => job.delay === delay && !job.probe)
    assert.equal(a.length,2)
    assert.notEqual(family(a[0]),family(a[1]))
  }
  const first = cases[0].job
  for (const change of [{delay:3},{probe:true},{id:'releasebuild-other-a'}])
    assert.throws(() => family({...first,...change}),/Unknown release case/)
})

test('T699 binds each order to its ordinary and observed builders and to the native check stream', () => {
  assert.deepEqual(cases.map(t => t.job.delay),[1,1,3,3])
  assert.equal(new Set(cases.map(t => family(t.job))).size,2)
  assert.deepEqual(['states','views','checks','stored','entries','markers','extraFaults'].map(k => sum(references,k)),
    [1524,1524,32,32,49512,8920,0])
  for (const {job,script} of cases) {
    const {id,probe,delay} = job
    const ref = references.find(t => t.id===id)
    const samples = traces.get(id)
    assert.deepEqual([job.digest,hash('sha256',script),stamp(samples),samples.length],
      [ref.scriptSHA256,ref.scriptSHA256,ref.eventsSHA256,+ref.markers])
    const checks = rows(699,'checks').filter(t => t.id===id)
    assert.deepEqual(checks.map(t => +t.beat),[0,50,100,150,200,250,300,350])
    assert(checks.every(t => t.stored===t.computed))
    const events = compareEvents(job,samples,samples)
    const s = events.releaseBuild
    assert.equal(events.different,0)
    assert.deepEqual([s.detached,s.order,s.issued,s.product,s.growth,s.complete,s.advances],
      [252,252+delay,true,255+delay,257+delay,279+delay,22])
    const a = rows(699,'construction').find(t => t.id===id)
    assert.deepEqual([+a.attach,+a.detach,+a.order,+a.firstProduct,+a.firstProgress,+a.complete,+a.attributed],
      [41,s.detached,s.order,s.product,s.growth,s.complete,s.advances])
    assert.deepEqual([s.effects,s.sources,s.requests,s.poses],probe ? [1,1,5,253] : [0,0,0,0])
    if (probe) assert.deepEqual(activation({job,events}),[])
    const used = activation({job,events},true)
    assert(used.every(t => t.state==='matched'))
    assert.equal(used.filter(t => t.stage==='point').length,probe ? 13 : 0)
    assert(used.some(t => t.id==='xsl0301' && t.stage==='work'))
  }
  assert(rows(699,'tails').every(t => t.firstBeat==='-' || +t.firstBeat>380))
})

test('T699 applies the held pose to both exhausts after the clock switches and the next pose to the moving build', () => {
  const calls = rows(699,'consumers')
  assert.equal(calls.length,10)
  assert.equal(tables.stages.length,6578)
  assert.equal(tables.stages.filter(t => t.status==='prior-body').length,208)
  const contrast = rows(699,'landing-contrast')
  assert.equal(contrast.length,52)
  assert(contrast.every(t => t.held424XYZ_IJK===t.observedXYZ_IJK))
  for (const list of Map.groupBy(contrast,t => t.id+'/'+t.sequence).values()) {
    assert.deepEqual(list.filter(t => t.first425XYZ_IJK!==t.observedXYZ_IJK).map(t => +t.slot),
      [3,4,8,9,10,11,16,17])
  }
  for (const {job} of cases.filter(t => t.job.probe)) {
    const own = calls.filter(t => t.id===job.id)
    assert.equal(own.length,5)
    const landing = own.filter(t => t.phase==='landing')
    assert.deepEqual(landing.map(t => +t.slot),[16,17])
    for (const t of landing) assert.deepEqual([+t.tick,+t.clockGroup,+t.seconds,+t.poseGroup,+t.frame],[257,425,0,424,75])
    const build = own.filter(t => t.slot==='13')
    assert.deepEqual(build.map(t => t.kind),['CreateAttachedEmitter','AttachBeamEntityToEntity','AttachBeamEntityToEntity'])
    for (const t of build) assert.deepEqual([+t.tick,+t.poseGroup,+t.frame],job.delay===1 ? [256,424,75] : [258,425,3])
    for (const call of own) {
      const t = tables.stages.find(t => t.id===job.id && t.sequence===call.sequence && t.slot===call.slot)
      assert.deepEqual([call.beforeAimXYZ_WXYZ,call.aimWXYZ,call.afterAimXYZ_WXYZ,call.measuredXYZ,call.inferredWorldWXYZ,call.measuredForward],
        [t.beforeAimXYZ_WXYZ,t.aimWXYZ,t.afterAimXYZ_WXYZ,t.worldXYZ,t.worldWXYZ,t.forward])
      const log = traces.get(job.id)[+call.event-1]
      const fields = log.marker.split('|')
      assert.deepEqual([log.tick,...fields.slice(0,5),...fields.slice(-2)],
        [call.tick,'request',call.actor,call.sequence,call.kind,call.selector,call.product,call.targetSelector])
      const origin = tables.points.find(t => t.id===job.id && t.sequence===call.sequence && t.slot===call.slot)
      assert.deepEqual(fields.slice(5,8),[origin.x,origin.y,origin.z])
    }
  }
})

test('T699 rejects a changed source, missing beam, late request, wrong product and swapped foot', () => {
  const {job} = cases[3]
  const data = traces.get(job.id)
  const bad = change => {
    const list = structuredClone(data)
    change(list)
    assert.throws(() => compareEvents(job,list,data))
  }
  const find = (list,prefix) => list.find(t => t.marker.startsWith(prefix))
  bad(list => {const r=find(list,'build|'); r.marker=r.marker.replace('xsb1101','uab1101')})
  bad(list => {const r=find(list,'request|2|127|'); r.marker=r.marker.replace('Left_Exhaust','Right_Exhaust')})
  bad(list => {const r=find(list,'point|2|1|10|'); r.marker=r.marker.replace('|10|','|11|')})
  bad(list => {const r=find(list,'request|2|131|Attach'); list.splice(list.indexOf(r),1)})
  bad(list => {const r=find(list,'request|2|131|Attach'); r.tick=String(+r.tick+1)})
  const changed = structuredClone(data)
  const clock = find(changed,'clock|2|131|')
  const fields = clock.marker.split('|')
  assert(+fields[5]>0)
  fields[5]='0'
  clock.marker=fields.join('|')
  const diff = compareEvents(job,data,changed)
  assert.deepEqual([diff.different,diff.first.tick,diff.first.field,diff.releaseBuild.poseFieldsOnly],[1,258,'fraction',false])
})

test('T700 separates builder, landing and foot corrections across all four inputs', () => {
  const runs = rows(699,'arms'), first = rows(699,'first')
  assert.equal(runs.length,16)
  for (const [arm,total] of [['installed',5244],['arm',3940],['landing',984],['full',0]]) {
    const trials = runs.filter(t => t.arm===arm)
    assert.deepEqual(new Set(trials.map(t => t.id)),new Set(references.map(t => t.id)))
    assert.equal(sum(trials,'different'),total)
    assert.equal(sum(first.filter(t => t.arm===arm),'rows'),total)
    for (const row of trials) {
      const r = references.find(t => t.id===row.id)
      assert.deepEqual([row.live,row.reads,row.states,row.checks,row.entries,row.markers],['1','2',r.states,r.stored,r.entries,r.markers])
      assert.equal(row.eventsSHA256===r.eventsSHA256,+row.different===0)
    }
  }
  const baseline = first.filter(t => t.arm==='installed')
  assert.deepEqual(['point','clock','source','request'].map(stage => sum(baseline.filter(t => t.stage===stage),'rows')),[4978,254,2,10])
  assert.deepEqual([...new Set(first.filter(t=>t.arm==='landing').map(t=>t.key))],['10','11'])
  assert(rows(699,'candidate-tails').every(t => +t.first>380))
})
