import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { actorLab, matchSeed, stem } from '../tools/differential/actor-lab.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { join, rotate } from '../spec/v2/evaluate.mjs'

const repo=resolve(import.meta.dirname,'..')
const path=(set,file)=>new URL('../spec/reference/fixtures/'+set+'/'+file,import.meta.url)
const rows=(name,set='T589')=>table(path(set,name+'.tsv'))
const plans=familyCases('podSeeds')
const values=words=>words.split(' ').map(w=>Buffer.from(w,'hex').readFloatBE())
const sums=(rs,fields)=>fields.split(' ').map(k=>rs.reduce((n,r)=>n+Number(r[k]),0))

test('T589 varies MatchSeed in the native configuration and keeps the T572 scripts',()=>{
  const old=actorLab(repo,'flat')
  const baseline=familyCases('podBands').map(generate)
  const headers=rows('headers'),ids=rows('identities')
  assert.equal(plans.length,6)
  assert.equal(new Set(headers.map(h=>h.headerExceptSeedDigest)).size,1)
  assert.equal(new Set(headers.map(h=>h.replaySHA256)).size,6)
  for(const [i,p] of plans.entries()){
    const {script,job}=generate(p),seed=9822+Math.floor(i/2)
    const ref=ids[i],h=headers[i],lab=actorLab(repo,'flat',job.id)
    const id='pods-589-xeb0104-'+seed+'-'+(i%2?'p':'a')
    assert.equal(job.id,id)
    assert.equal(script,baseline[i%2].script)
    assert.equal(job.digest,ref.scriptSHA256)
    assert.equal(lab.data['match.lua'],old.data['match.lua'].replace('MatchSeed=9821\n','MatchSeed='+seed+'\n'))
    assert.deepEqual([job.matchSeed,matchSeed(id),+ref.seed,+h.matchSeed,+h.replaySeed],Array(5).fill(seed))
    assert.deepEqual([ref.id,h.id,h.version,h.priorOwnerDiagnostics],[id,id,'3840','2'])
    assert.deepEqual(lab.files,{'match.lua':ref.matchSHA256,[stem+'.scmap']:ref.mapSHA256,
      [stem+'_scenario.lua']:ref.scenarioSHA256,[stem+'_save.lua']:ref.saveSHA256})
    assert.throws(()=>generate({...p,matchSeed:9821}))
    assert.throws(()=>generate({...p,probe:!p.probe}))
    assert.throws(()=>actorLab(repo,'slope',id))
  }
  assert.equal(matchSeed(),9821)
  assert.throws(()=>matchSeed('pods-589-xeb0104-9825-a'))
  assert.throws(()=>matchSeed('pods-589-xeb0104-9822-a-extra'))
})

test('T589 checks each stored report and the common marker sequence including the capped state',()=>{
  for(const row of rows('table-pins')){
    const text=readFileSync(path('T589',row.file),'utf8').replaceAll('\r\n','\n')
    assert.equal(hash('sha256',text),row.sha256,row.file)
    assert.equal(text.trimEnd().split('\n').length-1,+row.rows)
  }
  const receipts=rows('receipts')
  for(const [i,r]of rows('native').entries()){
    const h=rows('headers')[i],receipt=receipts[i]
    assert.deepEqual([r.id,r.nativeSHA256,r.scriptSHA256],[h.id,h.replaySHA256,receipt.scriptSHA256])
    assert.equal(r.nativeSHA256,receipt.replaySHA256)
    assert.deepEqual([r.writerStates,r.changedStates,r.changedChecks,r.missing,r.wrong,r.writerFaults,r.readerFaults],
      ['901','0','0','-','0','1','1'])
    const checks=rows('reports').filter(t=>t.id===r.id)
    assert.deepEqual(checks.map(t=>+t.tick),Array.from({length:19},(_,i)=>i*50))
    assert(checks.every(t=>t.writer===t.reader&&t.reader===t.stored))
    const tail=rows('shutdown')[i]
    assert.equal(+r.readerStates-901,+tail.tailStates)
    assert.equal(tail.stoppedBy,'--stop-beat')
  }
  const paired=rows('paired'),through=rows('through-cap')
  assert.equal(paired.length,3)
  assert(paired.concat(through).every(r=>r.differences==='-'))
  assert.deepEqual(sums(through,'states views checks entries'),[2703,2703,57,34206])
  assert.deepEqual(sums(paired,'events'),[90])
})

test('T589 composes each ancestor at the emitter call before comparing the world position and forward',()=>{
  const controls=rows('controls','T572')
  const poses=rows('poses')
  assert.equal(poses.length,26)
  const calls=rows('calls')
  assert.deepEqual(calls.map(c=>+c.selected),[3,4,2,7,1,0,0,6,6,6,3])
  for(const call of calls){
    const route=poses.filter(p=>p.id===call.id&&p.callMarker===call.marker)
    assert.equal(route.map(r=>r.slot).join(','),call.path)
    assert.equal(route.at(-1).computedWorldXYZ_WXYZ,call.computedSelectedWorldXYZ_WXYZ)
    const worlds=new Map([['-1',values(call.observedBodyXYZ_WXYZ)]])
    for(const [i,p]of route.entries()){
      assert.equal(p.observedBodyXYZ_WXYZ,call.observedBodyXYZ_WXYZ)
      assert.equal(+p.pointMarker,+call.marker+2+i)
      assert.equal(p.contribution,p.slot===p.selected?'direct':'ancestor')
      const control=controls.find(c=>c.slot===p.slot)
      if(control)assert.deepEqual([control.scaleBits,control.parent,control.scaledXYZ_WXYZ],
        ['3c343958',p.parent,p.localScaledXYZ_WXYZ])
      const world=join(values(p.localScaledXYZ_WXYZ),worlds.get(p.parent))
      worlds.set(p.slot,world)
      assert.deepEqual(world,values(p.computedWorldXYZ_WXYZ))
      assert.deepEqual([...world.slice(0,3),...rotate([0,0,1],world.slice(3))],values(p.observedXYZ_forward))
    }
  }
})

test('T590 separates five parent readings from three exhaust readings and keeps the earlier seeds',()=>{
  const runs=rows('trials','T590'),points=rows('points','T590'),poses=rows('poses')
  const inputs=new Map(rows('receipts').map(r=>[r.id,r]))
  assert.equal(runs.length,24)
  assert.equal(points.length,11)
  for(const r of runs){
    assert.deepEqual([r.live,r.ordered,r.strict,r.statesAfter,r.checksAfter],['1',r.changed==='0'?'1':'0','0','0','0'])
    assert(+r.viewsAfter>0)
    assert.equal(+r.changed,points.filter(p=>p.profile===r.profile&&p.id===r.id).length)
    if(r.set==='T589'){
      const ref=inputs.get(r.id)
      assert.deepEqual([r.script,r.replay,r.manifest,r.events],[ref.scriptSHA256,ref.replaySHA256,ref.manifestSHA256,ref.events])
    }
  }
  for(const [profile,changed] of [['base',8],['engine',3],['exhaust',0]]){
    const tests=runs.filter(r=>r.profile===profile&&r.set==='T589')
    assert.equal(new Set(tests.map(t=>t.id)).size,6)
    assert.deepEqual(sums(tests,'states checks stored views entries events changed'),[5406,114,114,5406,68412,46644,changed])
  }
  assert.deepEqual(sums(runs.filter(r=>r.set!=='T589'),'states checks stored entries events changed'),[5406,114,114,63964,42356,0])
  for(const p of points){
    const pose=poses.find(r=>r.id===p.id&&r.pointMarker===p.row)
    assert.deepEqual([p.tick,p.slot,p.selected,p.reference],[pose.tick,pose.slot,pose.selected,pose.observedXYZ_forward])
    assert.notEqual(p.reference,p.candidate)
    assert(p.slot==='6'||(p.profile==='base'&&p.slot==='3'))
  }
  assert.deepEqual(rows('first','T590').map(r=>[r.profile,r.tick,r.slot,r.field,r.reason]),[
    ['base','111','3','x','selected'],['base','112','3','x','ancestor'],['engine','112','6','x','selected']
  ])
})
