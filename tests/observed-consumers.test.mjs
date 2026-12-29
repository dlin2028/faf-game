import assert from 'node:assert/strict'
import test from 'node:test'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { decode, table } from './helpers/weapon-models.mjs'
import { join, rotate } from '../spec/v2/evaluate.mjs'

const f=Math.fround
const asset=name=>new URL('../spec/reference/fixtures/'+name,import.meta.url)

test('Screened stage and launch inputs match their receipts',()=>{
  for(const list of ['T428/S48-21265-pins','T429/aim429-handoff','T429/aim429-receipts','T430/ues0401-receipts']){
    for(const {file,bytes,sha256} of table(list)){
      assert.match(file,/^[a-zA-Z0-9-]+\.(tsv|md)$/)
      const b=readFileSync(new URL(file,asset(list)))
      assert.equal(b.length,+bytes,file)
      assert.equal(hash('sha256',b),sha256,file)
    }
  }
})

test('Beam origin and signed orientation come from the current aimed muzzle',()=>{
  const data=table('T428/S48-21265-stages')
  const beams=table('T428/S48-21265-beam')
  assert.equal(beams.length,4)
  for(const beam of beams){
    const sample=data.filter(s=>s.variant===beam.variant && s.frame===beam.frame)
    for(const stage of ['previous','current']){
      const [root,exit]=sample.filter(r=>r.stage===stage)
      assert.deepEqual([+root.slot,+root.parent,+exit.slot,+exit.parent],[0,-1,15,0])
      const body=decode(root.bodyXYZ_WXYZ)
      const parent=join(decode(root.savedLocalXYZ_WXYZ),body)
      assert.deepEqual(parent,decode(exit.parentWorldXYZ_WXYZ))
      const world=join(decode(exit.savedLocalXYZ_WXYZ),parent)
      assert.deepEqual(world,decode(exit.composedWorldXYZ_WXYZ))
      if(stage==='previous' && beam.frame==='21265'){
        assert.notDeepEqual(world,decode(beam.beamXYZ_WXYZ))
      }else{
        assert.notEqual(exit.savedLocalXYZ_WXYZ,exit.scaledRestXYZ_WXYZ)
        assert.deepEqual(world,decode(beam.beamXYZ_WXYZ))
        assert.deepEqual(rotate([0,0,1],world.slice(3)),decode(exit.forwardXYZ))
      }
    }
  }
  const trials=table('T428/trials')
  assert.equal(new Set(trials.map(r=>r.recordingSHA256)).size,1)
  assert.deepEqual(trials.map(r=>[+r.stateDiff,+r.checkDiff,+r.matchedBeatResult]),
    [[1675,33,6],[1675,33,6],[0,0,6]])
})

test('Active beam origins and zero-velocity projectile releases are measured separately from damage',()=>{
  const beams=table('T429/aim429-beams').filter(r=>r.enabled==='true')
  assert.equal(beams.length,75)
  assert.equal(beams.filter(r=>r.stage==='start').length,25)
  for(const b of beams)assert.deepEqual(decode(b.beamXYZ_WXYZ).slice(0,3),decode(b.exitXYZ))
  const shots=table('T429/aim429-births')
  assert.deepEqual(shots.map(r=>+r.tick),[18,38,58,78,98,118,138])
  for(const shot of shots){
    assert.equal(shot.slot,'3')
    assert.deepEqual(decode(shot.projectileXYZ_WXYZ).slice(0,3),decode(shot.exitXYZ))
    assert.deepEqual(decode(shot.velocityXYZ),[0,0,0])
  }
  const hits=table('T429/aim429-damage').filter(r=>r.unit==='uxl0021')
  assert.deepEqual(hits.filter(r=>+r.amount===120).map(r=>+r.tick),[33,53,73,93,113,133])
  assert.equal(hits.filter(r=>+r.amount===1).length,1)
  const rows=table('T429/sim-97')
  const before=rows.filter(r=>r.arm==='sim-97'),after=rows.filter(r=>r.arm!=='sim-97')
  assert.equal(before.length,4)
  assert.equal(before.reduce((sum,r)=>sum+Number(r.badStates),0),458)
  assert.equal(before.reduce((sum,r)=>sum+Number(r.badChecks),0),10)
  assert.equal(after.length,4)
  for(const r of after){
    const old=before.find(b=>b.id===r.id)
    for(const k of ['native','manifest','script','kit'])assert.equal(r[k],old[k])
    assert.deepEqual([+r.live,+r.ordered,+r.strict],[1,1,0])
  }
})

test('UES0401 reverses just after the observation and reaches the closed stop one tick after a residual',()=>{
  const times=table('T430/ues0401-phases')
  const seconds=[0,0,0],end=[3,f(92/30),1.5]
  const scale=[90,92,96].map((n,i)=>f(n/end[i]))
  assert.equal(times.length,294)
  let slider=0
  for(const [i,r] of times.entries()){
    const tick=i+5
    assert.equal(+r.scriptTick,tick)
    const rate=tick===5?0:tick<=9||tick>260?1:-1
    assert.equal(+r.advanceRate,rate)
    for(let k=0;k<3;k++)seconds[k]=Math.min(end[k],Math.max(0,f(seconds[k]+f(.1*rate))))
    assert.deepEqual(decode(r.seconds186_187_188),seconds,'seconds '+tick)
    assert.deepEqual(decode(r.frames186_187_188),seconds.map((x,k)=>f(x*scale[k])),'frames '+tick)
    if(tick>=102 && tick<=106)slider=Math.max(-.5,f(slider-f(.1)))
    if(tick>=172)slider=Math.min(0,f(slider+f(.1)))
    assert.equal(decode(r.sliderY)[0],slider,'slider '+tick)
  }
})

test('The three UES0401 opening stages give the sampled signed worlds on both providers',()=>{
  const stages=table('T430/ues0401-stages')
  assert.equal(stages.length,272)
  for(const rows of Map.groupBy(stages,r=>r.variant+'/'+r.scriptTick).values()){
    const parents=new Map([[-1,decode(rows[0].bodyXYZ_WXYZ)]])
    for(const r of rows){
      const world=join(decode(r.finalLocal),parents.get(+r.parent))
      assert.deepEqual(world,decode(r.worldXYZ_WXYZ))
      assert.deepEqual([...world.slice(0,3),...rotate([0,0,1],world.slice(3))],decode(r.observedXYZ_forward))
      parents.set(+r.slot,world)
    }
  }
})
