import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, familyCases, table } from '../tools/differential/cases.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/T716/'+name+'.tsv',import.meta.url))
const trials=rows('trials'),paths=rows('paths'),shots=rows('shots'),poses=rows('poses')
const plans=['sniperModes','sniperSwitch','longDirect'].flatMap(familyCases)
const select=(branch,records=shots)=>records.filter(r=>r.branch===branch)
const series=(first,n,step)=>Array.from({length:n},(_,i)=>first+i*step)

test('T716 pins the spotter, weapon switch, target and observation schedule',()=>{
  assert.equal(plans.length,10)
  assert.equal(trials.length,10)
  for (const [i,p]of plans.entries()){
    const {job,script}=generate(p)
    const t=trials[i]
    assert.deepEqual(generate(job),{job,script})
    assert.deepEqual([job.id,job.digest,job.precision],[t.id,t.script,t.branch])
    assert.deepEqual(job.support,[{id:'uel0105',x:104,z:84}])
    assert.deepEqual([job.start,job.ground.order,job.enemy,job.cap],[30,36,'ueb1301',360])
    assert.deepEqual(job.ground.slots,[1,2,3,4])
    assert.deepEqual([t.states,t.checks,t.views,t.live,t.strict,t.actions],['361','8','361','1','0','151#1'])
    assert.equal(script.includes("mark('ammo'"),job.probe)
    assert.equal(script.includes("mark('stance'"),job.probe&&t.unit==='xsl0305')
    assert.equal(script.includes('SetScriptBit'),['sniper','change'].includes(t.branch))
    assert.throws(()=>generate({...p,precision:'unknown'}))
    assert.throws(()=>generate({...p,start:31}))
    assert.throws(()=>generate({...job,support:[{...job.support[0],z:85}]}))
    assert.throws(()=>generate({...job,actors:[{...job.actors[0],route:[0]}]}))
  }
  const sums=['states','checks','stored','entries','events'].map(k=>trials.reduce((n,t)=>n+ +t[k],0))
  assert.deepEqual(sums,[3610,80,77,47372,3636])
})

test('T716 keeps all three mounts bound and changes ammunition on MainGun',()=>{
  const stance=rows('stance'),bindings=rows('bindings')
  const shot1='sdfsnipershot01',shot2='sdfsnipershot02'
  for(const [branch,on,ticks]of [
    ['normal',Infinity,series(39,9,38)],['sniper',6,[44,196,348]],['change',60,[39,82,234]]
  ]){
    const bits=select(branch,stance)
    assert.equal(bits.length,354)
    bits.forEach(({tick,sniper},i)=>assert.deepEqual([+tick,+sniper],[i+5,+(i+5>=on)]))
    const calls=select(branch)
    assert.deepEqual(calls.map(t=>+t.tick),ticks)
    assert.deepEqual(select(branch,bindings).map(t=>[+t.index,t.label,+t.bound,+t.calls]),
      [[1,'DummyWeapon',1,0],[2,'MainGun',1,ticks.length],[3,'SniperGun',1,0]])
    for(const s of calls)
      assert.deepEqual([s.mount,s.ammo,s.aimSlots],['2',+s.tick>=on?shot2:shot1,'4'])
  }
})

function point(ref,slot){
  const pose=poses[+ref-1]
  assert.equal(pose.ref,ref)
  const k=pose.path.split('/').indexOf(String(slot))
  assert(k>=0)
  return pose.points.split('/')[k]
}

test('T716 follows the projectile exit independently of the spinning cannon',()=>{
  assert.equal(shots.length,80)
  const disrupt=select('disrupt'),cannon=select('cannon')
  assert.deepEqual(disrupt.map(t=>+t.tick),series(45,16,20))
  assert(disrupt.every(t=>t.ammo==='adfshielddisruptor01'&&t.aimSlots==='2'))
  assert.deepEqual(cannon.map(t=>+t.tick),[59,155,251,347].flatMap(t=>series(t,t===347?4:15,3)))
  assert(cannon.every(t=>t.ammo==='tdfheavyplasmagatlingcannon01'&&t.aimSlots==='1'&&t.slot==='5'))
  assert.deepEqual([2,3,4,5,6].map(slot=>new Set(cannon.map(t=>point(t.before,slot))).size),[2,42,2,2,48])
  const tree=rows('parents')
  for(const s of shots){
    const path=paths.find(p=>p.branch===s.branch&&p.index===s.mount)
    assert.equal(path.selector,s.selector)
    assert.equal(s.expected,s.victim)
    assert.equal(s.before,s.after)
    assert.equal(point(s.before,s.slot).slice(0,24),s.muzzle)
    assert.equal(point(s.target,s.aimSlots).slice(0,24),s.aim)
    assert.match(s.birth,/^[a-f0-9]{56}0{24}$/)
    assert.equal(s.birth.slice(0,24),s.muzzle)
    let parent='-1'
    for(const slot of path.path.split('/')){
      const p=tree.find(t=>t.unit===path.unit&&t.slot===slot)
      assert.equal(p.parent,parent)
      assert.match(p.scaled_XYZ_WXYZ,/^[a-f0-9]{8}( [a-f0-9]{8}){6}$/)
      parent=slot
    }
    assert.equal(parent,s.slot)
  }
})

test('T716 retains both partial originals and the separate complete repeats',()=>{
  const checks=rows('checks'),repeat=rows('repeats')
  assert.equal(checks.length,32)
  assert.equal(repeat.length,4)
  for(const [i,r]of repeat.entries()){
    const t=trials[i]
    assert.equal(t.id,r.id)
    assert.deepEqual(['states','views','entries','events','checks','live'].map(k=>r[k]),
      [t.states,t.views,t.entries,t.events,t.checks,'1'])
    const sequence=checks.filter(q=>q.id===r.id)
    assert.equal(+r.stored,8)
    assert.deepEqual(sequence.map(q=>+q.beat),series(0,8,50))
    assert.equal(sequence.filter(q=>q.firstAdvance==='-').map(q=>q.beat).join(',')||'-',t.missing)
    for(const q of sequence){
      assert(+q.repeatAdvance>=+q.beat)
      assert.match(q.digest,/^[a-f0-9]{32}$/)
    }
  }
  assert.deepEqual(checks.filter(q=>q.firstAdvance==='-').map(q=>[+q.beat,+q.repeatAdvance]),
    [[350,355],[300,304],[350,351]])
})
