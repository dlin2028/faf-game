import assert from 'node:assert/strict'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { commonDifference, compareEvents } from '../tools/differential/compare.mjs'
import { activation } from '../tools/differential/report.mjs'

const fixture=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const jobs=familyCases('defense').map(r=>generate(r).job)
const numbers=words=>words.split(' ').map(w=>Buffer.from(w,'hex').readFloatBE())

test('T570 regenerates the ordinary and observed tactical and strategic scripts',()=>{
  const expected=fixture('T570/identities')
  assert.deepEqual(jobs.map(j=>j.id),expected.map(r=>r.id))
  for(const [i,job] of jobs.entries()){
    const r=expected[i]
    assert.deepEqual([job.field,job.seed,job.cap,job.digest],[r.field,+r.seed,+r.cap,r.scriptSHA256])
    assert.deepEqual(job.units.filter(u=>u.injure).map(u=>u.key).sort(),
      fixture('T570/results').filter(s=>s.case===job.variant).map(s=>s.unit).sort())
  }
  for(const plan of familyCases('defense'))assert.throws(()=>generate({...plan,probe:!plan.probe}))
})

// Synthetic parser inputs, limited to damage, transfer and firing. Use the
// measured samples where available. Uninjured IDs, HP, census unit counts
// and unmeasured adjacent points are placeholders, not replay evidence.
function sample(job){
  const take=name=>fixture('T570/'+name).filter(r=>r.case===job.variant)
  const rows=[],ids=new Map(), damage=take('damage'), shots=take('launch'), poses=take('poses')
  const emit=(tick,...fields)=>rows.push({tick:String(tick),marker:fields.join('|')})
  const point=(r,...fields)=>{
    emit(r.tick,...fields,...numbers(r.observedXYZForward))
    if(r.projectedDifference==='1')rows.at(-1).projected=[...fields,...numbers(r.projected115XYZForward)].join('|')
  }
  for(const [i,u] of job.units.entries()){
    const hit=damage.find(r=>r.unit===u.key)
    ids.set(u.key,hit?.owner??String(100+i))
    emit(5,'spawn',ids.get(u.key),u.key,u.army,u.x,16,u.z,u.role,hit?.initialHP??1)
    if(hit)emit(job.cap-2,'site',hit.owner,0,1)
  }
  for(const r of damage){
    emit(r.tick,'hit',r.owner,r.event,r.source,r.type,r.amount,r.initialHP)
    emit(r.tick,'result',r.owner,r.event,r.HP,r.dead,r.destroyed)
    emit(+r.tick+1,'follow',r.owner,r.event,r.nextHP,r.nextDead,r.nextDestroyed)
  }
  for(const r of take('requests')){
    emit(r.tick,'request',r.owner,r.operation,r.type,r.selector,r.slot)
    if(r.slot!=='-1')point(poses.find(p=>+p.marker===+r.marker+1),'point',r.owner,r.slot,r.operation)
  }
  for(const r of [...take('transfers'),...take('wrecks')].sort((a,b)=>a.marker-b.marker)){
    if(r.operation)emit(r.tick,r.operation,r.owner,...(r.values==='-'?[]:r.values.split('|')))
    else point(r,'wreck-point',r.owner,r.entity,r.reason,r.slot)
  }
  for(const r of shots){
    const u=job.units.find(u=>u.key===r.actor), e=ids.get(r.actor)
    emit(r.tick,'launch',e,'string',r.selector,r.target,...numbers(r.targetXYZ))
    emit(r.tick,'pose',e,'launch',u.x,16,u.z,1,0,0,0)
    for(const slot of u.route){
      const pose=poses.find(p=>p.stage==='launch'&&p.tick===r.tick&&+p.slot===slot)
      if(pose)point(pose,'point',e,slot,'launch')
      else emit(r.tick,'point',e,slot,'launch',...(+r.slot===slot?numbers(r.measuredXYZ_forward):[0,0,0,0,0,1]))
    }
    emit(r.tick,'birth',e,r.projectile,...numbers(r.birthXYZ_WXYZ_velocity_target))
    emit(r.nextTick,'follow',e,r.projectile,...numbers(r.nextXYZ_WXYZ_velocity_target))
    if(r.impactTick!=='-'){
      emit(r.impactTick,'impact',e,r.projectile,r.impactKind,r.victim)
      emit(r.impactTick,'contact',e,r.projectile,...numbers(r.impactXYZ_WXYZ_velocity_target))
    }
    emit(r.lostTick,'lost',e,r.projectile)
  }
  emit(job.cap-1,'end')
  rows.sort((a,b)=>a.tick-b.tick)
  return {rows,shots,projected:rows.map(({tick,marker,projected})=>({tick,marker:projected??marker}))}
}

for(const job of jobs.filter(j=>j.probe)){
  const {rows,shots,projected}=sample(job)
  const index=prefix=>rows.findIndex(r=>r.marker.startsWith(prefix))
  const change=(i,column,value)=>rows.with(i,{...rows[i],marker:rows[i].marker.split('|').with(column,value).join('|')})

  test(job.id+' separates projectile follow from next-tick injury in both comparison paths',()=>{
    const ordinary=rows.filter(r=>/^(spawn|hit|result|site|gone|end)\b|^follow\|\d+\|(injure|lethal)\|/.test(r.marker))
    const control=jobs.find(j=>j.variant===job.variant&&!j.probe)
    assert.equal(compareEvents(control,ordinary,ordinary).different,0)
    const injury=rows.findIndex(r=>/^follow\|\d+\|injure/.test(r.marker))
    const flight=rows.findIndex(r=>/^follow\|\d+\|\d/.test(r.marker))
    const changed=change(flight,10,'-1')
    assert.equal(commonDifference(job,ordinary,changed),null)
    assert.equal(commonDifference(job,ordinary,change(injury,3,'-1')).field,'health')
    const events=compareEvents(job,rows,changed)
    assert.deepEqual([events.first.field,events.first.input.operation,events.first.input.projectile],['vx','follow',shots[0].projectile])
    assert.deepEqual(events.defense.reference.rounds.map(r=>[r.id,r.tick,r.selector,r.projectile,r.contact,r.victim]),
      shots.map(r=>[r.actor,+r.tick,r.selector,r.projectile,r.impactTick==='-'?undefined:+r.impactTick,r.victim==='-'?undefined:r.victim]))
  })

  test(job.id+' attributes projected pose errors to the selected live, launch or wreck points',()=>{
    const events=compareEvents(job,rows,projected)
    const uses=fixture('T573/uses').filter(r=>r.profile==='base'&&r.id===job.id)
    for(const r of uses.filter(r=>['numeric','named','special','visibility','muzzle','adjacent','source','prop','emitted','adjacentProp'].includes(r.stage))){
      assert.deepEqual(events.defense.uses[r.unit][r.stage],{rows:+r.rows,different:+r.different},r.unit+'/'+r.stage)
    }
    assert.deepEqual(activation({job,events}),[])
    const credits=activation({job,events},true)
    assert(credits.some(r=>r.stage==='point'&&r.state==='different'))
    assert(credits.some(r=>r.stage==='birth'&&r.state==='matched'))
    // Multiple adjacent slots differ too. Change only the requested slot
    // so crediting a neighbour cannot pass on aggregate counts alone.
    for(const e of fixture('T570/emissions').filter(r=>r.case===job.variant)){
      const i=index(['wreck-point',e.owner,e.entity,'emission',e.slot,''].join('|'))
      const {first,defense}=compareEvents(job,rows,rows.with(i,projected[i]))
      assert.deepEqual([first.tick,first.slot,first.input.operation,first.input.subject],[+e.tick,+e.slot,'emitted',e.entity])
      assert.equal(defense.uses[e.unit].adjacentProp.different,0)
    }
  })

  test(job.id+' rejects incomplete or misattributed reference operations',()=>{
    const reject=bad=>assert.throws(()=>compareEvents(job,bad,rows))
    for(const stage of ['follow','contact','wreck-point','point'])reject(rows.toSpliced(index(stage+'|'),1))
    reject(rows.toSpliced(rows.findIndex(r=>/^follow\|\d+\|\d/.test(r.marker)),1))
    reject(change(index('launch|'),3,'wrong'))
    reject(change(index('launch|'),4,shots[0].projectile))
    reject(change(index('impact|'),3,'Water'))
    reject(change(index('impact|'),4,'-1'))
    reject(change(index('hit|'),3,'999'))
    const numeric=rows.findIndex(r=>/^request\|\d+\|CreateAttachedEmitter\|number/.test(r.marker))
    reject(change(numeric,4,'0'))
  })
}
