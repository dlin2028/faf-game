import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import {controls,world} from './frame.mjs'
import {proposals} from './proposals.mjs'

const table=name=>read(import.meta.url,name)
const shots=table('flight-observations')
const effects=table('flight-effects')
const records=table('flight-records')
const deltas=table('flight-deltas')
const used=table('flight-inputs')
const pins=Object.fromEntries(used.map(r=>[r.item,r.sha256]))
const models=proposals()
const fields={
  fixed:[224,64,0],east:[52,110,90],oblique:[190,105,-27],
  turn:[38,119,142],left:[44,53,-74]
}
const places=Object.keys(fields)
const subjects={
  fixed:['R',...Object.keys(models)],
  east:['R','S31','K04','K05','K06','K07'],
  oblique:['R','S31','K04','K05','K06','K07'],
  turn:['R','S31','K06','K07'],left:['R','S31','K07']
}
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
const list=r=>r.beats==='-'?[]:r.beats.split(',').map(Number)
const unique=v=>[...new Set(v)].sort((a,b)=>a-b)
const pair=(p,m)=>select(deltas,p,m)
const sha=s=>createHash('sha256').update(s).digest('hex')
const digest=/^[0-9a-f]{64}$/

test('the earlier recording, map and reader pin all five placements',()=>{
  const prior=Object.fromEntries(table('../T78/stationary-inputs').map(r=>[r.item,r.sha256]))
  assert.equal(used.length,15)
  assert.equal(new Set(Object.values(pins)).size,15)
  for(const [key,name] of Object.entries({reader:'reader',replay:'final2','creationlab.scmap':'terrain',
    'creationlab_save.lua':'save','creationlab_scenario.lua':'descriptor',fixed_plain:'script',fixed_observed:'watch2'}))
    assert.equal(pins[key],prior[name])
  const ref=one(table('../T78/stationary-streams').filter(r=>r.profile==='R2'))
  assert.deepEqual(hashes(latest('fixed','R')),hashes(ref))
  const source=table('../T06/samples').filter(r=>r.test==='final2')
  assert.equal(source.length,61)
  assert.equal(records.length,67)
  for(const r of records){
    const {place:p,model:m,role}=r
    assert.ok(subjects[p].includes(m))
    assert.ok(['plain','observed'].includes(role))
    assert.equal(r.script_sha256,pins[p+'_'+role])
    for(const h of [...hashes(r),r.script_sha256,r.receipt_sha256])assert.match(h,digest)
    assert.equal(r.registry_sha256,ref.registry_sha256)
    assert.equal(+r.exit,+(r.check50!==source[50].native))
    assert.equal(+r.warnings,8+Number(r.exit))
    assert.equal(+r.package_ops,9659)
    assert.equal(+r.model_ops,+(m!=='R'))
    assert.equal(+r.reference_ops,104-Number(r.model_ops))
    assert.equal(+r.states,73)
    assert.equal(+r.live_entries,15036)
    assert.equal(r.check0,source[0].native)
    assert.match(r.check50,/^[0-9a-f]{32}$/)
    assert.equal(+r.objects,role==='observed'?10:0)
    assert.equal(+r.absences,0)
    assert.equal(+r.entries,18866+276*(r.views-74))
    const accepted=latest(p,m,role)
    for(const k of ['states_sha256','checks_sha256','registry_sha256','check50','observations_sha256'])
      assert.equal(r[k],accepted[k])
    if(r.views==='74')assert.deepEqual(hashes(r),hashes(accepted))
    if(role==='observed')assert.match(r.observations_sha256,digest)
    else assert.equal(r.observations_sha256,'-')
  }
  assert.deepEqual(records.filter(r=>r.views!=='74').map(r=>+r.views).sort(),[73,73,75,75,75,75,75,75,76,76])
  assert.equal(new Set(places.map(p=>latest(p,'R').check50)).size,5)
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
    if(m==='K07')assert.deepEqual(hashes(accepted),hashes(control))
  }
})

test('the carrier and its two objects independently reproduce each observed sample',()=>{
  const id=1342177284
  assert.equal(shots.length,10*cases.length)
  const tags={83:'83:uaa0310:uaa0310',125:'125:uaa0303:-',[id]:id+':-:-'}
  for(const [p,m] of cases){
    const sample=select(shots,p,m)
    const [x,z,yaw]=fields[p],theta=yaw*Math.PI/360
    const start=vector(frame(p,m,5,83))
    assert.deepEqual(start.slice(0,3),[x,16,z])
    for(const [i,n] of [Math.cos(theta),0,Math.sin(theta),0].entries())
      assert.ok(Math.abs(n-start[3+i])<=2**-23)
    const log=[]
    for(const t of [5,8,43,50]){
      const carrier=vector(frame(p,m,t,83))
      assert.deepEqual(carrier,vector(frame(p,'R',t,83)))
      for(const k of (t>=43?[83,id,125]:[83,id])){
        const r=frame(p,m,t,k),launcher=k===id?tags[83]:'-'
        assert.equal(r.parent,'83')
        assert.equal(r.launcher,k===id?'83':'-')
        assert.equal(r.enabled,k===id?'false':'-')
        const parts=[r.x,r.y,r.z,r.qw,r.qx,r.qy,r.qz]
        log.push(['OBJECT',t,tags[k],tags[83],launcher,r.enabled,k===83?'0.0399999991':'-'].join(' '))
        log.push(['WORLD',t,k,...parts].join(' '))
        if(k===83)continue
        if(t===5)assert.deepEqual(vector(r),[0,0,0,1,0,0,0])
        else if(m!=='R'){
          const prediction=world(controls(models[m],k===id?13:15),carrier,.04)
          assert.deepEqual(prediction,vector(r),[p,m,t,k].join(' '))
        }
        if(m==='K07')assert.deepEqual(vector(r),vector(frame(p,'R',t,k)))
      }
    }
    assert.equal(sample.length,10)
    assert.equal(sha(log.join('\n')+'\n'),latest(p,m,'observed').observations_sha256)
  }
})

test('all differing live entries belong to the two earlier objects and their measured ticks',()=>{
  assert.equal(effects.length,cases.length)
  assert.equal(deltas.length,2*(cases.length-places.length))
  const totals={fixed:[75,75,75,75,0,75,0,0],east:[75,74,19,12,0],
    oblique:[75,73,19,5,0],turn:[75,8,0],left:[75,0]}
  const span=beats=>[beats.length,beats.length?String(beats[0]):'-',beats.length?String(beats.at(-1)):'-']
  for(const [p,m] of cases){
    const e=row(p,m)
    const details=pair(p,m)
    if(m==='R'){
      assert.equal(details.length,0)
      assert.equal(+e.live_entries,0)
      continue
    }
    const counts=totals[p]
    assert.equal(+e.live_entries,counts[subjects[p].indexOf(m)-1])
    assert.deepEqual(details.map(r=>r.id),['50000004','0000007d'])
    for(const [i,r] of details.entries()){
      const beats=list(r),first=i?42:5
      assert.deepEqual(unique(beats),beats)
      assert.ok(beats.every(n=>Number.isSafeInteger(n)&&n>=first&&n<=60))
      assert.deepEqual(span(beats),[+r.live,r.first,r.last])
      assert.equal(+r.introduced,0)
      assert.equal(+r.restored+Number(r.live),61-first)
      const unchanged=m==='S31'||(m==='K01'&&i===1)||(m==='K02'&&i===0)
      assert.equal(+r.retained,unchanged?61-first:0)
      assert.equal(+r.third,r.live-r.retained)
      assert.ok(+r.later>=0&&+r.later<=(i?13:11))
    }
    const merged=details.flatMap(list)
    const beats=unique(merged)
    assert.deepEqual(span(merged.slice().sort((a,b)=>a-b)),[+e.live_entries,e.first_entry,e.last_entry])
    assert.deepEqual(span(beats),[+e.live_states,e.first_state,e.last_state])
    assert.deepEqual(span(beats),[+e.live_views,e.first_view,e.last_view])
    for(const k of ['restored','retained','third','introduced'])
      assert.equal(+e[k],details.reduce((a,r)=>a+Number(r[k]),0))
    assert.equal(+e.later_entries,details.reduce((a,r)=>a+Number(r.later),0))
    if(m==='K06'||m==='K07')assert.equal(+details[0].live,0)
    if(m==='K07')assert.deepEqual([e.restored,e.later_entries,e.later_states,e.later_views],['75','0','0','0'])
  }
})

test('consecutive public samples localize all 17 K06 differences on the calibration turns',()=>{
  const rows=table('precision-samples'),passes=table('precision-records')
  assert.deepEqual(passes.map(r=>[r.place,r.model,r.pass,r.views]),[
    ['east','R','1','74'],['east','K06','1','74'],['oblique','R','1','75'],
    ['oblique','R','2','74'],['oblique','K06','1','74']
  ])
  for(const r of passes){
    for(const h of [r.script_sha256,r.observations_sha256,r.receipt_sha256,...hashes(r)])
      assert.match(h,digest)
    const c=latest(r.place,r.model)
    assert.equal(+r.objects,58)
    assert.equal(+r.entries,18866+(r.views-74)*276)
    for(const k of streams){
      const equal=k==='entries'||k==='views'?r.views==='74':true
      assert.equal(r[k+'_sha256']===c[k+'_sha256'],equal)
    }
  }
  assert.equal(passes[2].observations_sha256,passes[3].observations_sha256)
  assert.equal(rows.length,36)
  const samples=[]
  for(const p of ['east','oblique']){
    const changed=[]
    const group=rows.filter(r=>r.place===p)
    assert.equal(group.length,18)
    for(const [i,r] of group.entries()){
      assert.equal(+r.tick,43+i)
      const carrier=vector(r,'carrier_'),actual=vector(r,'K06_'),target=vector(r,'reference_')
      samples.push([carrier,target])
      if([43,50].includes(+r.tick)){
        assert.deepEqual(carrier,vector(frame(p,'R',+r.tick,83)))
        assert.deepEqual(target,vector(frame(p,'R',+r.tick,125)))
        assert.deepEqual(actual,vector(frame(p,'K06',+r.tick,125)))
      }
      assert.deepEqual(actual,world(controls(models.K06,15),carrier,.04))
      assert.deepEqual(target,world(controls(models.K07,15),carrier,.04))
      let differences=0
      for(const [j,v] of actual.entries()){
        if(v===target[j])continue
        assert.ok(j===0||j===2)
        assert.equal(target[j]-v,2**(Math.floor(Math.log2(target[j]))-23))
        differences++
        changed.push(+r.tick)
      }
      assert.ok(differences<=1)
    }
    assert.equal(changed.length,p==='east'?7:3)
    assert.deepEqual(unique(changed.flatMap(n=>[n-1,n])),list(pair(p,'K06')[1]))
  }
  for(const t of [43,50])samples.push([83,125].map(id=>vector(frame('fixed','R',t,id))))
  const agrees=[0,1,2,3,4].map(n=>{
    const chain=controls(models.K06,15)
    chain.at(-1).local[2]+=n*2**-16
    const matches=samples.map(([ship,target])=>world(chain,ship,.04).every((v,i)=>v===target[i]))
    assert.equal(matches.at(-1),n<4)
    return matches.filter(Boolean).length
  })
  assert.deepEqual(agrees,[28,28,38,38,29])
})
