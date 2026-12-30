import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { table } from '../tools/differential/tables.mjs'

const data=(caseId,key)=>table(new URL('../spec/reference/fixtures/T'+caseId+'/'+key+'.tsv',import.meta.url))
const sha=x=>createHash('sha256').update(x).digest('hex')
const list=s=>s==='-'?[]:s.split(',').map(Number)

test('Shared actions resolve on each model independently',()=>{
  const all=data(454,'control/bindings'),omitted=data(454,'control/omitted')
  assert.equal(all.length,10)
  assert.equal(new Set(all.map(r=>r.clip)).size,5)
  assert.equal(omitted.length,12)
  const count=key=>all.reduce((n,r)=>n+list(r[key]).length,0)
  assert.deepEqual([count('referenceSlots'),count('sim100Slots')],[152,140])
  for(const r of all){
    const peer=all.find(x=>x.group===r.peer)
    assert.deepEqual([r.clip,r.group,r.clipSHA256,r.installedClipSHA256],
      [peer.clip,peer.peer,peer.clipSHA256,peer.installedClipSHA256])
    assert.deepEqual([r.extra,r.changed],['-','-'])
    const slots=list(r.referenceSlots),installed=list(r.sim100Slots)
    const missing=omitted.filter(x=>x.group===r.group).map(x=>+x.slot)
    assert.deepEqual(slots.filter(i=>!installed.includes(i)),missing)
    assert.deepEqual(missing,list(r.missing))
  }
  const measured=omitted.filter(r=>r.use.startsWith('charge-'))
  assert.deepEqual(measured.map(r=>+r.slot),[15,16,18])
  assert(measured.every(r=>r.newTrackWouldAlsoBindPeerSlot==='-'))
  const calls=data(454,'control/dispatch').filter(r=>r.projectedXYZMismatch==='1')
  assert.equal(calls.length,24)
  assert(calls.every(c=>c.slot==='18'&&c.selector==='Turret_Left_Muzzle'))
  assert.deepEqual([calls[0].order,calls[0].tick,calls[0].phase],['2','20','42340001'])
})

test('Two isolated corrections recover poses with matching native state on both arms',()=>{
  for(const [id,points,named,tick,name] of [[454,438,24,10,'forwardY'],[457,471,118,5,'x']]){
    const rows=data(id,'comparison'),inputs=data(id,'pair/native')
    assert.equal(rows.length,4)
    for(const r of rows){
      const pin=inputs.find(p=>p.id===r.id)
      const mismatch=r.run==='100'&&r.id.endsWith('-p')
      assert.deepEqual([r.scriptSHA256,r.recordingSHA256,r.states,r.checks],
        [pin.scriptSHA256,pin.nativeSHA256,pin.writerStates,pin.writerChecks])
      assert.deepEqual([+r.pointDiff,+r.namedDiff,+r.different],mismatch?[points,named,points+named]:[0,0,0])
      assert.deepEqual([r.firstTick,r.firstField],mismatch?[String(tick),name]:['-','-'])
      assert.equal(r.strict,'0')
    }
  }
})

test('All selected death channels have signed little-endian 76-frame receipts',()=>{
  const sources=data(458,'paths/341-inputs'),values=data(458,'paths/341-values')
  const layers=data(460,'intervention')
  assert.deepEqual(sources.map(t=>+t.slot),list(layers.at(-1).slots))
  for(const x of sources){
    const t=values.find(v=>v.refSha256===x.refSha256)
    const samples=Buffer.alloc(76*28)
    for(const [j,key] of ['X','Y','Z','QW','QX','QY','QZ'].entries()){
      const words=t[key].split(',')
      assert.equal(words.length,76)
      words.forEach((word,i)=>{
        assert.match(word,/^[a-f0-9]{8}$/)
        samples.writeUInt32LE(Number.parseInt(word,16),i*28+j*4)
      })
    }
    assert.equal(sha(samples),t.refSha256)
  }
  for(const l of layers){
    assert.equal(sha(JSON.stringify([[l.path,+l.bytes,l.sha256]])+'\n'),l.indexSHA256)
    const selected=list(l.slots)
    for(const i of selected){
      const joint=sources.find(t=>+t.slot===i)
      assert.equal(joint.clip,l.path)
      assert(i===0||selected.includes(+joint.parent))
    }
  }
})

test('The shorter intervention passes the live check and still displaces five area effects',()=>{
  const rows=data(460,'comparison'),inputs=data(460,'pair/native')
  assert.equal(rows.length,8)
  for(const [layer,states,markers,births,areas] of [
    ['sim100',108,573,4,8],['root',107,516,3,8],['plume',0,364,0,5],['all',0,0,0,0]
  ]){
    const pair=rows.filter(r=>r.layer===layer)
    assert.deepEqual(pair.map(r=>r.id).sort(),inputs.map(r=>r.id).sort())
    for(const r of pair){
      const probe=r.id.endsWith('-p'),pin=inputs.find(p=>p.id===r.id)
      assert.deepEqual([r.replay,r.script],[pin.nativeSHA256,pin.scriptSHA256])
      assert.deepEqual([+r.states,+r.checks,+r.views,+r.entries,+r.markers],[201,5,201,1676,probe?1035:4])
      assert.deepEqual([+r.stateDiff,r.firstState,r.firstCheck,+r.nativeMismatch],
        [states,states?'83':'-',states?'100':'-',states?2:0])
      assert.deepEqual([+r.markerDiff,+r.birth,+r.area,+r.draw],probe?[markers,births,areas,0]:[0,0,0,0])
      const sum=['point','read','launch','birth','next','area'].reduce((n,k)=>n+Number(r[k]),0)
      assert.equal(sum,+r.markerDiff)
      if(!states)assert.equal(+r.strict,probe?0:1)
    }
  }
})
