import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import {controls,world} from '../T82/frame.mjs'
import {proposals,terminals,operating} from './proposals.mjs'

const table=name=>read(import.meta.url,name)
const shots=table('flight-observations')
const effects=table('flight-effects')
const records=table('flight-records')
const deltas=table('flight-deltas')
const used=table('flight-inputs')
const pins=Object.fromEntries(used.map(r=>[r.item,r.sha256]))
const fields={fixed:[32,176,0],near:[10,222,0],east:[11,222,90],west:[9,223,-90]}
const places=Object.keys(fields)
const subjects={fixed:['R','S31','Q01','Q02','Q03'],near:['R','S31'],east:['R','S31'],west:['R','S31']}
const cases=places.flatMap(p=>subjects[p].map(m=>[p,m]))
const one=rows=>{
  assert.equal(rows.length,1)
  return rows[0]
}
const select=(rows,p,m)=>rows.filter(r=>r.place===p&&r.model===m)
const row=(p,m)=>one(select(effects,p,m))
const streams=['states','checks','views','entries','registry']
const hashes=r=>streams.map(k=>r[k+'_sha256'])
function latest(p,m,role='plain'){
  const attempts=select(records,p,m).filter(r=>r.role===role)
  assert.deepEqual(attempts.map(r=>+r.pass),attempts.map((_,i)=>i+1))
  assert.equal(attempts.at(-1).views,'74')
  return attempts.at(-1)
}
const f=Math.fround
const vector=(r,key='')=>['x','y','z','qw','qx','qy','qz'].map(k=>f(+r[key+k]))
const frame=(p,m,t,id)=>one(select(shots,p,m).filter(r=>+r.id===id&&+r.tick===t))
const object=(p,m,t,n)=>vector(frame(p,m,t,n===-1?81:1342177281+n))
const calibration=index=>object('fixed','R',8,index)
const pitch=object('fixed','S31',8,0).slice(3)
const models=proposals(calibration(-1),pitch,terminals.map((_,i)=>calibration(i)))
const sha=s=>createHash('sha256').update(s).digest('hex')
const digest=/^[0-9a-f]{64}$/

test('the earlier recording, map and reader pin the four placements',()=>{
  const prior=Object.fromEntries(table('../T78/stationary-inputs').map(r=>[r.item,r.sha256]))
  assert.equal(used.length,13)
  assert.equal(new Set(Object.values(pins)).size,13)
  for(const [key,name] of Object.entries({reader:'reader',replay:'final1','creationlab.scmap':'terrain',
    'creationlab_save.lua':'save','creationlab_scenario.lua':'descriptor',fixed_plain:'script',fixed_observed:'watch1'}))
    assert.equal(pins[key],prior[name])
  const ref=one(table('../T78/stationary-streams').filter(r=>r.profile==='R1'))
  assert.deepEqual(hashes(latest('fixed','R')),hashes(ref))
  const source=table('../T06/samples').filter(r=>r.test==='final1')
  assert.equal(source.length,61)
  assert.equal(records.length,27)
  for(const r of records){
    const {place:p,model:m,role}=r
    assert.ok(subjects[p].includes(m))
    assert.ok(['plain','observed'].includes(role))
    assert.equal(r.script_sha256,pins[p+'_'+role])
    for(const h of [...hashes(r),r.script_sha256,r.receipt_sha256])assert.match(h,digest)
    assert.equal(r.registry_sha256,ref.registry_sha256)
    assert.equal(+r.exit,+(r.check50!==source[50].native))
    assert.equal(+r.warnings,8+Number(r.exit))
    assert.equal(+r.package_ops,9705)
    assert.equal(+r.model_ops,+(m!=='R'))
    assert.equal(+r.reference_ops,102-Number(r.model_ops))
    assert.equal(+r.states,73)
    assert.equal(+r.live_entries,15530)
    assert.equal(r.check0,source[0].native)
    assert.match(r.check50,/^[0-9a-f]{32}$/)
    assert.equal(+r.objects,role==='observed'?28:0)
    assert.equal(+r.absences,0)
    assert.equal(+r.entries,19468+286*(r.views-74))
    const accepted=latest(p,m,role)
    for(const k of ['states_sha256','checks_sha256','registry_sha256','check50','observations_sha256'])
      assert.equal(r[k],accepted[k])
    if(r.views==='74')assert.deepEqual(hashes(r),hashes(accepted))
    if(role==='observed')assert.match(r.observations_sha256,digest)
    else assert.equal(r.observations_sha256,'-')
  }
  assert.deepEqual(records.filter(r=>r.views!=='74').map(r=>+r.views).sort(),[75,75,75,76])
  assert.equal(new Set(places.map(p=>latest(p,'R').check50)).size,4)
  for(const [p,m] of cases){
    const control=latest(p,'R')
    const accepted=latest(p,m)
    assert.deepEqual(hashes(accepted),hashes(latest(p,m,'observed')))
    const e=row(p,m)
    for(const [i,k] of ['states','checks','views','entries'].entries()){
      const changed=+e['live_'+k]+(k==='checks'?0:+e['later_'+k])
      assert.equal(hashes(accepted)[i]===hashes(control)[i],changed===0)
    }
    assert.equal(+e.live_checks,+(accepted.check50!==control.check50))
    assert.equal(accepted.exit,p==='fixed'&&m==='R'?'0':'1')
  }
})


test('all four model pins derive from the fixed field alone and no vertex data change',()=>{
  const pins=table('models')
  assert.deepEqual(pins.map(r=>r.label),Object.keys(models))
  const prior=one(table('../T76/interventions-files').filter(r=>r.test==='final1'&&r.label==='A'))
  assert.equal(sha(models.S31),prior.sha256)
  const at=models.S31.readUInt32LE(8)
  for(const {label,sha256} of pins){
    const bytes=models[label]
    assert.equal(sha(bytes),sha256)
    assert.equal(bytes.length,models.S31.length)
    const altered=new Set()
    for(let i=0;i<bytes.length;i++)if(bytes[i]!==models.S31[i]){
      const index=Math.floor((i-at)/108)
      const within=i-at-108*index
      assert.ok(terminals.includes(index)&&within<92)
      altered.add(index)
    }
    const slots={S31:[],Q01:[14,15],Q02:[17,18],Q03:terminals}
    assert.deepEqual([...altered],slots[label])
  }
})

test('the independent pitch predicts every non-transient gameplay reading of the four authored models',()=>{
  assert.equal(shots.length,220)
  for(const [p,m] of cases){
    const [x,z,a]=fields[p]
    const h=a*Math.PI/360
    const ship=object(p,m,5,-1)
    assert.deepEqual(ship,[x,12,z,f(Math.cos(h)),0,f(Math.sin(h)),0])
    assert.notDeepEqual(ship.slice(0,3),object(p,m,43,-1).slice(0,3))
    for(const t of [5,8,43,50]){
      const pose=object(p,m,t,-1)
      assert.deepEqual(pose,object(p,'R',t,-1))
      for(const [i,slot] of terminals.entries()){
        const reading=frame(p,m,t,1342177281+i)
        assert.deepEqual([reading.parent,reading.launcher,reading.enabled],['81','81','false'])
        const value=vector(reading)
        if(t===5)assert.deepEqual(value,[0,0,0,1,0,0,0])
        else if(m!=='R'){
          const chain=operating(models[m],slot,pitch)
          assert.deepEqual(world(chain,pose,.085),value,p+' '+m+' '+t+' '+slot)
        }
      }
    }
  }
  for(const [i] of terminals.entries()){
    const q=object('fixed','Q03',8,i)
    assert.deepEqual(q.slice(0,3),calibration(i).slice(0,3))
    assert.notDeepEqual(q.slice(3),calibration(i).slice(3))
    for(const t of [43,50]){
      const target=object('fixed','R',t,i),actual=object('fixed','Q03',t,i)
      const step=2**(Math.floor(Math.log2(target[0]))-23)
      if(t===43)assert.equal((actual[0]-target[0])/step,i<2?3:-4)
      assert.notDeepEqual(actual,target)
    }
  }
})

test('the earlier and shifted starts admit no common lateral displacement for object three',()=>{
  const feasible=['fixed','near'].map(place=>{
    const ship=object(place,'R',8,-1)
    assert.deepEqual(ship.slice(3),[1,0,0,0])
    const support=operating(models.S31,17,pitch).slice(0,-1)
    assert.ok(support.every(row=>row.local[0]===0))
    assert.equal(world(support,ship,.085)[0],ship[0])
    const x=object(place,'R',8,2)[0]
    const half=2**(Math.floor(Math.log2(x))-24)
    assert.equal(f(x-2*half),x-2*half)
    assert.equal(f(x+2*half),x+2*half)
    assert.notEqual(f(x-1.5*half),x)
    assert.notEqual(f(x+1.5*half),x)
    return [x-ship[0]-half,x-ship[0]+half]
  })
  assert.equal(feasible[0][0]-feasible[1][1],2**-21)
})

test('each change is limited to its selected pair and no ordered comparison recovers',()=>{
  assert.equal(effects.length,11)
  assert.equal(deltas.length,28)
  for(const [p,m] of cases){
    const e=row(p,m),items=select(deltas,p,m)
    if(m==='R'){
      assert.equal(items.length,0)
      assert.deepEqual(Object.values(e).slice(2).filter(v=>v!=='-').map(Number),Array(11).fill(0))
      continue
    }
    assert.deepEqual(items.map(v=>v.id),['50000001','50000002','50000003','50000004'])
    const expected=[56,5,60,1,56,5,60,224,5,60,11,11,44,0]
    assert.deepEqual(Object.values(e).slice(2,16).map(Number),expected)
    let changed=0
    for(const [i,r] of items.entries()){
      const third=m==='Q03'||(m==='Q01'&&i<2)||(m==='Q02'&&i>=2)
      assert.deepEqual(r.beats.split(',').map(Number),Array.from({length:56},(_,j)=>5+j))
      assert.deepEqual(Object.values(r).slice(3,-1).map(Number),[56,5,60,11,0,third?0:56,third?56:0,0])
      changed+=+r.third
    }
    assert.deepEqual([+e.retained,+e.third,+e.introduced],[224-changed,changed,0])
  }
})
