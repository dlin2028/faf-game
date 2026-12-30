import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'

const fixture=p=>new URL('../spec/reference/fixtures/T'+p,import.meta.url)
const rows=p=>table(fixture(p+'.tsv'))
const stock=p=>rows('458/stock/S28-'+p)

test('The last six alternate fields keep both failures and all 36 source outcomes',()=>{
  const cases=rows('441/sim-98'),inputs=rows('441/coverage')
  assert.equal(new Set(inputs.map(r=>r.field)).size,6)
  assert.equal(cases.length,6)
  for(const r of cases){
    const input=inputs.find(s=>s.case===r.case)
    assert.equal(r.recordingSHA256,input.nativeSHA256)
    assert.equal(+input.natural,1)
    assert.equal(+r.referenceEnd+1,+r.states)
    assert.equal(+r.checks,Math.floor(+r.referenceEnd/50)+1)
    assert.equal(+r.storedReports,+r.checks)
    assert.equal(+r.readerMatch,Number(!['S28','S52'].includes(r.case)))
  }
  const total=k=>cases.reduce((n,r)=>n+Number(r[k]),0)
  assert.deepEqual(['states','checks','referenceResults','matchedBeatResult'].map(total),[136628,2735,36,32])
  const spans=rows('441/sim-98-windows').filter(r=>r.scope==='reader'&&r.case==='S52')
  assert.deepEqual(spans.map(r=>[r.field,+r.first,+r.last]),[
    ['state',15039,15053],['state',21502,21503],['state',28088,28089],['check',15050,15050]
  ])
})

test('S28 control and stock measurements retain their independently supplied digests',()=>{
  for(const [folder,index,n] of [['stock','S28-diagnostics',24],['target','pins',13]]){
    const root='458/'+folder+'/',pins=rows(root+index)
    assert.equal(pins.length,n)
    for(const {file,sha256,bytes} of pins){
      assert.match(file,/^[\w.-]+\.(?:tsv|md)$/)
      const text=readFileSync(fixture(root+file),'utf8').replaceAll('\r\n','\n')
      // The sealed notes ended with one Windows line break after the LF body.
      const content=file.endsWith('.md')?text.replace(/\n$/,'\r\n'):text
      if(bytes)assert.equal(Buffer.byteLength(content),+bytes,file)
      assert.equal(hash('sha256',content),sha256,file)
    }
  }
})

test('S28 navigation gains one cell while only the inherited point moves across the grid',()=>{
  const ends=stock('8110-goals').filter(r=>r.snapshot==='8110')
  assert.deepEqual(ends.map(r=>[r.role,r.anchorXZ,r.primaryMinMaxXZ,+r.cells]),[
    ['reference','1434 1193','1441 1193 1459 1211',8],
    ['sim-100','1434 1193','1442 1192 1460 1210',9]
  ])
  const paths=stock('8150-paths')
  for(const goal of ends){
    const cells=paths.filter(r=>r.role===goal.role&&r.beat==='8110'&&r.actor===goal.actor)
    assert.equal(cells.length,+goal.cells)
    assert.equal(cells.map(r=>r.x+','+r.z).join(' '),goal.pathXZ)
  }
  const arms=rows('458/prefix')
  assert.deepEqual(arms.map(r=>r.slots),['0,1','0,1,2'])
  const pins=stock('8150-pins'),[source]=pins
  assert.equal(source.recording,rows('441/sim-98').find(r=>r.case==='S28').recordingSHA256)
  for(const r of pins){
    assert.equal(r.states,source.states)
    assert.equal(r.checks===source.checks,r.role==='reference')
    assert.equal(r.recording,source.recording)
    assert.equal(r.prefix,source.prefix)
  }
  for(const r of arms){
    assert.equal(r.recordingSHA256,source.recording)
    assert.equal(r.prefixSHA256,source.prefix)
    assert.equal(r.stateSHA256,source.states)
    assert.equal(r.checkSHA256,source.checks)
    assert.equal(r.manifestSHA256,pins.find(p=>p.role==='sim-100').manifest)
    assert.deepEqual([+r.prefixBytes,+r.reads,+r.states,+r.stateDiff,+r.checks,+r.checkDiff,+r.nativeMismatches],
      [71369,4,9001,0,181,0,0])
  }
})

test('S28 first unequal state contains exactly the three second-wave births on both arms',()=>{
  const [sample]=stock('23958-prefix'),entries=stock('23958-entries')
  assert.deepEqual([sample.beat,sample.firstState,sample.firstCheck],['23958','23958','8150'])
  assert.deepEqual([+sample.sameRandomTable,+sample.refCursor,+sample.simCursor],[1,517,517])
  assert.equal(+sample.differingKeys,3)
  const births=stock('23958-births')
  assert.equal(births.length,6)
  assert.deepEqual(entries.map(r=>r.key),['10400001','10400008','1040000e'])
  for(const entry of entries){
    const [a,b]=births.filter(r=>r.key===entry.key)
    assert.deepEqual([a.role,b.role],['reference','sim-100'])
    for(const k of ['actor','slot','phase','sampledFive','acceleration','inferredSpeed'])
      assert.equal(a[k],b[k],k)
    assert.notEqual(a.inferredDirectionXYZ,b.inferredDirectionXYZ)
    const xyz=pose=>pose.split(' ').slice(0,3)
    assert.notDeepEqual(xyz(a.birthXYZ_WXYZ),xyz(b.birthXYZ_WXYZ))
    assert.notDeepEqual(xyz(a.completedXYZ_WXYZ),xyz(b.completedXYZ_WXYZ))
  }
})
