import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { table } from '../tools/differential/cases.mjs'

const rows=file=>table(new URL('../spec/reference/fixtures/'+file+'.tsv',import.meta.url))
const totals=(rows,keys)=>keys.split(' ').map(k=>rows.reduce((s,r)=>s+Number(r[k]),0))
const trials=rows('T585/trials'), stages=rows('T585/stages'), files=rows('T585/files'), loads=rows('T585/loads')
const receipts=rows('T584/receipts')
const points=rows('T585/points'), timers=rows('T584/timer-order'), water=rows('T585/water')
const profiles=['base','parent','child','held']
const installed='7e03e191340df7cc191c9c76701fced4b405fb60fc0af17da1161300c49969ee'

test('T585 compares each native carrier recording on sim-116 and all three restricted interventions',()=>{
  assert.deepEqual([...new Set(trials.map(t=>t.profile))],profiles)
  assert.equal(files.length,7)
  assert.equal(loads.length,40)
  for(const [i,profile] of profiles.entries()){
    const series=trials.filter(r=>r.profile===profile), assets=files.filter(f=>f.profile===profile)
    assert.equal(assets.length,[0,2,2,3][i])
    const ordered=assets.map(r=>[r.path,+r.bytes,r.sha256])
    assert.deepEqual(ordered,ordered.slice().sort())
    const layer=i?hash('sha256',JSON.stringify(ordered)+'\n'):'-'
    assert(assets.every(f=>f.layer===layer&&/^\/units\/u[er]a0104\/\w+\.sca$/.test(f.path)))
    assert.deepEqual(series.map(r=>r.id).sort(),receipts.map(r=>r.id).sort())
    assert.deepEqual(totals(series,'states checks stored views entries events changed live ordered strict'),
      [3006,66,66,3006,28504,18484,[7,2,0,0][i],6,[4,5,6,6][i],0])
    for(const t of series){
      const receipt=receipts.find(r=>r.id===t.id)
      assert.deepEqual([t.pin,t.layer,t.script,t.manifest,t.replay,t.reference],
        [installed,layer,receipt.scriptSHA256,receipt.manifestSHA256,receipt.replaySHA256,receipt.eventsSHA256])
      assert.equal(t.observed===t.reference,t.changed==='0')
      assert.deepEqual([t.statesAfter,t.checksAfter],['0','0'])
      const filter=r=>r.profile===profile&&r.id===t.id
      assert.deepEqual(totals(stages.filter(filter),'rows different'),[+t.events,+t.changed])
      assert.equal(points.filter(filter).length,+t.changed)
      const reads=loads.filter(filter)
      assert.equal(reads.length,t.id.includes('ura0104')?2:1)
      for(const r of reads){
        assert(+r.reads>0)
        assert.equal(r.source,assets.some(f=>f.path===r.path)?'diagnostic':'content')
      }
    }
  }
})

test('Correcting the parent restores both water reads before the child restores direction',()=>{
  const first=rows('T585/first')
  assert.deepEqual(first.map(r=>[r.profile,r.unit,+r.tick,+r.draw,+r.slot,r.stage,r.field]),[
    ['base','ura0104',274,26,36,'point','forwardX'],
    ['base','uea0104',265,14,38,'read','x'],
    ['base','uea0104',265,14,26,'point','x'],
    ['parent','uea0104',265,14,38,'point','forwardX']
  ])
  assert.equal(water.length,48)
  assert.deepEqual(water.filter(r=>r.referenceY!==r.candidateY).map(r=>[r.profile,+r.tick,+r.slot]),
    [['base',265,38],['base',273,38]])
  for(const row of water){
    const t=timers.find(r=>r.id===row.id&&r.serial===row.serial)
    assert.deepEqual([row.tick,row.slot,row.draw,row.side,row.referenceY],
      [t.tick,t.slot,t.draw,'above',t.worldXYZ.split(' ')[1]])
  }
  for(const r of points){
    const words=r.reference.split(' '), measured=r.candidate.split(' ')
    assert.notEqual(r.reference,r.candidate)
    assert.equal(words.length,r.stage==='read'?3:6)
    if(r.slot==='36'||r.profile==='parent'){
      assert.equal(r.stage,'point')
      assert.deepEqual(measured.slice(0,3),words.slice(0,3))
      assert.notDeepEqual(measured.slice(3),words.slice(3))
    }else{
      assert.notDeepEqual(measured.slice(0,3),words.slice(0,3))
    }
  }
})

test('The held local corrections can be invisible in rounded endpoint readings',()=>{
  const rowsByMask=rows('T584/projection')
  assert.equal(rowsByMask.length,14)
  for(const [slot,omit,full] of [['36','191/36','192/36,191/36'],['40','-','192/40']]){
    const mask=name=>rowsByMask.find(r=>r.slot===slot&&r.includedGroupSlot===name)
    assert.deepEqual([mask(omit).firstUnequalLocal,mask(omit).matchesBoth],[slot,'1'])
    assert.deepEqual([mask(full).firstUnequalLocal,mask(full).matchesBoth],['-','1'])
  }
  for(const tick of ['265','273']){
    const uea=rowsByMask.filter(r=>r.slot==='38'&&r.tick===tick)
    assert.deepEqual(uea.map(r=>[r.includedGroupSlot,r.matchesXYZ,r.matchesForward]),[
      ['-','0','0'],['120/26','1','0'],['120/38','0','0'],['120/26,120/38','1','1']
    ])
  }
})
