import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

function read(key) {
  const [head,...rows]=readFileSync(join(process.env.T12_FACTS||import.meta.dirname,key+'.tsv'),'utf8').trim().split(/\r?\n/)
  const cols=head.split('\t')
  return rows.map(row=>{
    const v=row.split('\t')
    assert.equal(v.length,cols.length)
    return Object.fromEntries(cols.map((name,i)=>[name,v[i]]))
  })
}
for(const [id,x,z] of [['short1',128,132],['oblique1',134,134]])test('UEF '+id+' has two observed shots per arm',()=>{
  const results=read('results').filter(r=>r.id===id)
  assert.equal(results.length,1)
  assert.equal(results[0].beats,'111')
  assert.equal(+results[0].distance,Math.hypot(x-128,z-120))
  const oblique=id==='oblique1'
  const first=oblique?'34':'32'
  const row=results[0]
  assert.deepEqual([row.state_diff,row.view_diff,row.entry_diff,row.entity],[first,first,first,'10000001'])
  assert.deepEqual([row.ref_first_loss,row.sim3_first_loss],oblique?['38','38']:['35','36'])
  assert.equal(row.ref_loss_beats,oblique?'38,48,59,69,79,89,99,109':'35,45,55,65,75,85,95,105')
  assert.equal(row.sim3_loss_beats,oblique?row.ref_loss_beats:'36,46,56,66,76,86,96,106')
  const overlay=read('controls').filter(r=>r.id===id)
  assert.equal(overlay.length,1)
  assert.equal(overlay[0].digest,row.sim3_digest)
  for(const k of ['state','view','check','entry'])assert.equal(overlay[0][k+'_diff_sim3'],'-')
  const checks=read('checks').filter(r=>r.id===id)
  assert.deepEqual(checks.map(r=>r.beat),['0','50','100'])
  assert.deepEqual(checks.map(r=>r.reference!==r.sim3),[false,!oblique,!oblique])
  for(const arm of ['reference','replacement']){
    const frames=read('frames').filter(r=>r.id===id&&r.arm===arm)
    const shots=read('shots').filter(r=>r.id===id&&r.arm===arm)
    assert.equal(frames.length,12)
    assert.equal(shots.length,2)
    const actors=frames.filter(r=>r.phase!=='start'&&r.entity.startsWith('0'))
    assert.equal(actors.length,6)
    for(const row of actors){
      assert.deepEqual([+row.x,+row.y,+row.z],row.entity==='00000000'?[128,16,120]:[x,16,z])
      assert.equal(+row.heading_rad,row.entity==='00000000'?0:3.14159274)
    }
    for(const [i,r] of shots.entries()){
      assert.equal(r.entity,'1000000'+(i+1))
      const positions=frames.filter(f=>f.entity===r.entity)
      assert.deepEqual(positions.map(f=>f.phase),['first','second'])
      assert.equal(+positions[0].tick,+r.first_sample_tick)
      assert.equal(+positions[1].tick,+positions[0].tick+1)
      assert(+r.hp_before>+r.hp_after)
      assert(+r.loss_beat>+r.created_beat)
      assert.equal(r.deleted_beat,r.loss_beat)
    }
  }
})
