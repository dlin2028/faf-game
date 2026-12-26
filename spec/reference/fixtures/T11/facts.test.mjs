import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import test from 'node:test'

const root=process.env.T11_FACTS||import.meta.dirname
function rows(file){
  const [head,...lines]=readFileSync(join(root,file+'.tsv'),'utf8').trimEnd().split(/\r?\n/)
  const names=head.split('\t')
  assert.equal(new Set(names).size,names.length)
  return lines.map(line=>{
    const fields=line.split('\t')
    assert.equal(fields.length,names.length)
    for (const value of fields) assert.match(value,/^[a-zA-Z0-9_.,+-]+$/)
    return Object.fromEntries(names.map((k,i)=>[k,fields[i]]))
  })
}
const results=rows('results'), checks=rows('checks'), frames=rows('frames'), shots=rows('shots'), overlays=rows('controls')
const one=(items,key)=>{const matches=items.filter(r=>Object.entries(key).every(([k,v])=>r[k]===v));assert.equal(matches.length,1);return matches[0]}
const attacks=['attack1','attack2','attack3','attack4','near1']
test('all nine cases include three native checks, four hold controls stay idle',()=>{
  assert.equal(results.length,9)
  assert.equal(checks.length,27)
  for (const [i,id] of ['hold1','hold2','hold3','hold4',...attacks].entries()){
    const x=one(results,{id})
    assert.equal(x.beats,'111')
    assert.equal(x.target,'uel0001')
    for(const beat of ['0','50','100']){
      const c=one(checks,{id,beat})
      for(const s of [c.reference,c.sim3])assert.match(s,/^[0-9a-f]{32}$/)
      assert.equal(c.reference!==c.sim3,i>=6&&beat!=='0')
    }
    assert.equal(x.check_diff,i>=6?'50':'-')
    const beat=['-','-','-','-','32','32','31','36','32'][i]
    for(const key of ['state_diff','view_diff','entry_diff'])assert.equal(x[key],beat)
    if(i<4){
      assert.equal(x.ref_loss_beats,'-')
      assert.equal(x.sim3_loss_beats,'-')
      assert.equal(x.ref_hp_110,'12000')
      assert.equal(x.sim3_hp_110,'12000')
    }else{
      assert.equal(x.lane,'e')
      assert.equal(x.entity,id==='attack3'?'50000000':'10000001')
      assert.notEqual(x.ref_digest,x.sim3_digest)
    }
  }
})
test('shorter UEF interval exposes a one-beat hit delay despite matching creates',()=>{
  const far=one(results,{id:'attack1'}),near=one(results,{id:'near1'})
  assert.deepEqual([far.distance,near.distance],['16','15.5'])
  assert.equal(far.ref_loss_beats,'37,47,57,67,77,87,97,107')
  assert.equal(far.sim3_loss_beats,far.ref_loss_beats)
  assert.equal(near.ref_loss_beats,'36,46,56,66,76,86,96,106')
  assert.equal(near.sim3_loss_beats,far.ref_loss_beats)
  assert.equal(near.ref_hp_110,'11274')
  assert.equal(near.sim3_hp_110,'11273')
})
test('first two projectile starts have fixed actors and distinct updates',()=>{
  assert.equal(frames.length,120)
  assert.equal(shots.length,20)
  const expected=[[127.531937,127.521141],[127.718758,127.713181],[127.635315,127.626129],[127.638336,127.638336],[127.538567,127.527054]]
  for(const [index,id] of attacks.entries())for(const shot of ['1','2']){
    const a=one(shots,{id,arm:'reference',shot}),b=one(shots,{id,arm:'replacement',shot})
    assert.equal(a.create_digest,b.create_digest)
    assert.notEqual(a.update_digest,b.update_digest)
    for(const row of [a,b]){
      const {arm,entity}=row
      const tick=(id==='attack4'?37:33)+10*(+shot-1)
      assert.equal(+row.created_beat,tick-1)
      assert.equal(row.loss_beat,row.deleted_beat)
      assert(+row.hp_after<+row.hp_before)
      const first=one(frames,{id,arm,phase:'first',entity})
      const second=one(frames,{id,arm,phase:'second',entity})
      assert.equal(+first.tick,tick)
      assert.equal(+second.tick,tick+1)
      if(arm==='reference')assert.equal(+first.x,expected[index][shot-1])
      else assert(+first.x>128)
      assert(+second.z>+first.z)
      for (const q of [first,second]) assert(Math.abs(Math.hypot(q.qw,q.qx,q.qy,q.qz)-1)<0.000001)
      const actor=one(frames,{id,arm,entity:'00000000',phase:'shot'+shot})
      const target=one(frames,{id,arm,entity:'00100000',phase:'shot'+shot})
      assert.deepEqual([+actor.x,+actor.y,+actor.z,+actor.heading_rad],[128,16,120,0])
      assert.deepEqual([+target.x,+target.y,+target.z,+target.heading_rad],[128,16,id==='near1'?135.5:136,3.14159274])
    }
  }
})
test('substituting both unit folders reproduces the replacement in every lane',()=>{
  assert.equal(overlays.length,11)
  for(const id of attacks){
    const ref=one(results,{id})
    const both=one(overlays,{id,arm:ref.shooter===ref.target?'isolate':'pair'})
    assert.equal(both.digest,ref.sim3_digest)
    for(const k of ['state','view','check','entry'])assert.equal(both[k+'_diff_sim3'],'-')
    if(ref.shooter!==ref.target){
      const a=one(overlays,{id,arm:'isolate'}),b=one(overlays,{id,arm:'defender'})
      assert.equal(new Set([ref.ref_digest,a.digest,b.digest,both.digest]).size,4)
      assert.equal(a.entry_diff_ref,ref.entry_diff)
      assert.equal(b.entry_diff_ref,ref.entry_diff)
    }
  }
})
test('pins name no private directories and are unique',()=>{
  const pins=rows('pins')
  assert.equal(new Set(pins.map(r=>r.file)).size,pins.length)
  for(const pin of pins)assert.match(pin.sha256,/^[0-9a-f]{64}$/)
  for(const file of ['headless_x64.exe','server_x64.exe','sim-3.manifest.json','registry',...attacks.map(id=>id+'.scfareplay')]) one(pins,{file})
})
