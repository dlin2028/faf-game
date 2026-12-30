import test from 'node:test'
import assert from 'node:assert/strict'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { table } from '../tools/differential/tables.mjs'

const rows=key=>table(new URL('../spec/reference/fixtures/'+key+'.tsv',import.meta.url))
const total=(rs,key)=>rs.reduce((n,r)=>n+Number(r[key]),0)

for(const [n,windows,arm,expected]of [
  [444,{pilot:'carrierPilot',reverse:'carrierReverse',land:'carrierLand'},'e',[68,34068,748,404950,142925]],
  [445,{pilot:'ferryPilot',fleet:'ferryRoster'},'marker',[20,12020,260,116184,17628]]
])test('T'+n+' ties ordinary and probe measurements to the generated orders',()=>{
  const base='T'+n+'/'
  const all=rows(base+'trials')
  const tests=all.filter(t=>t.arm===arm)
  assert.deepEqual([tests.length,...['states','checks','entries','events'].map(k=>total(tests,k))],expected)
  assert.equal(total(tests,'strict'),1)
  const pending=new Set(tests.map(r=>r.id))
  for(const [window,name]of Object.entries(windows)){
    const src=base+window+'/'
    const recordings=rows(src+'native'),pairs=rows(src+'paired')
    const jobs=familyCases(name).map(c=>generate(c).job)
    assert.equal(recordings.length,jobs.length)
    assert.equal(pairs.length*2,jobs.length)
    for(const job of jobs){
      const t=tests.find(t=>t.id===job.id)
      assert(pending.delete(job.id))
      const r=recordings.find(r=>r.id===job.id)
      const p=pairs.find(p=>p.id===job.id.slice(0,-2))
      assert.equal(p.differences,'-')
      assert.deepEqual([job.digest,t.script,r.nativeSHA256,t.manifest],
        [r.scriptSHA256,r.scriptSHA256,t.native,job.probe?p.probeSHA256:p.ordinarySHA256])
      assert.deepEqual([t.live,t.ordered,t.missing,t.desyncs,t.badEvents,t.badTailStates,t.badTailChecks],
        ['1','1','0','0','0','0','0'])
      assert.equal(+t.states,job.cap+1)
      assert.equal(+t.checks,1+job.cap/50)
      assert.equal(t.checks,t.reports)
    }
  }
  assert.equal(pending.size,0)
  if(n===444){
    const original=all.filter(t=>t.arm==='sim-98')
    assert.deepEqual(['live','ordered','badEvents'].map(k=>total(original,k)),[68,40,2697])
    const hits=Object.keys(windows).flatMap(w=>rows(base+w+'/timer-order'))
    const paths=rows(base+'water-differences')
    assert.deepEqual([hits.length,hits.reduce((n,h)=>n+h.path.split('/').length,0),paths.length,
      total(paths,'selectedXYZDifferent'),total(paths,'surfaceCrossed')],[136,475,18,16,0])
    for(const p of paths){
      assert(p.path.split('/').includes(p.firstSlot))
      assert(hits.some(r=>r.id===p.id&&r.tick===p.tick&&r.draw===p.draw&&r.slot===p.slot&&r.path===p.path))
      assert.notEqual(p.sim98XYZ_forward,p.exactXYZ_forward)
    }
  }else{
    const r=rows(base+'roster')
    assert.equal(r.length,10)
    assert(r.every(t=>t.type==='17'&&t.landed!=='-'&&t.return8==='-'))
    assert.equal(total(r,'posePoints'),3202)
    assert.deepEqual(r.filter(t=>t.delivery8!=='-').map(t=>[t.case,t.delivery8]),[['ferry-445-uaa0107','184']])
    assert.equal(r.filter(t=>t.arrival8!=='-').length,3)
  }
})
