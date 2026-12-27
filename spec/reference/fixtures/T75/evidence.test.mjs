import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {read} from '../T33/revision.mjs'

const table=name=>read(import.meta.url,name)
const runs=table('runs')
const fields=table('fields')
const positions=table('positions')
const changes=table('state-deltas')
const source=table('../T74/streams').filter(r=>r.series==='1')
const digests=['states','checks','views','entries','registry'].map(s=>s+'_sha256')
const columns=row=>digests.map(k=>row[k])
const get=(field,name)=>runs.find(r=>r.field===field&&r.proposal===name)
const shots=(field,name,id='1342177284')=>positions.filter(r=>r.field===field&&r.proposal===name&&r.id===id)
const pose=r=>[r.x,r.y,r.z,r.qw,r.qx,r.qy,r.qz].map(v=>Math.fround(+v))

test('the four script pairs preserve the original report boundary',()=>{
  const models=table('models').map(r=>r.proposal)
  const matrix={
    fixed:['R',...models], turns:['R','C02','C09','C12','C32'],
    validation:['R','C09','C12','C32'],reserve:['R','C32']
  }
  assert.deepEqual(fields.map(r=>r.field),Object.keys(matrix))
  const scripts=fields.flatMap(r=>[r.plain_script,r.observed_script])
  assert.equal(new Set(scripts).size,8)
  for(const s of scripts)assert.match(s,/^[0-9a-f]{64}$/)
  assert.equal(fields[0].plain_script,table('../T74/inputs').find(r=>r.item==='plain_script').sha256)
  assert.deepEqual(runs.map(r=>[r.field,r.proposal]),Object.entries(matrix).flatMap(([f,ns])=>ns.map(n=>[f,n])))
  const samples=table('../T74/samples')
  const first=samples[0].check_R,last=samples[50].check_R
  for(const row of runs){
    const mismatch=Number(row.check50!==last)
    const ref=row.proposal==='R'
    assert.equal(row.original_ops,ref?'88':'0')
    assert.equal(row.generated_ops,ref?'0':'88')
    assert.equal(row.report_mismatch,String(mismatch))
    assert.equal(row.exit,String(mismatch))
    assert.equal(row.warnings,String(8+mismatch))
    if(row.field!=='fixed')assert.equal(mismatch,1)
    for(const digest of columns(row))assert.match(digest,/^[a-f0-9]{64}$/)
    assert.equal(row.registry_sha256,source[0].registry_sha256)
    const checks='0 '+first+'\r\n50 '+row.check50+'\r\n'
    assert.equal(createHash('sha256').update(checks).digest('hex'),row.checks_sha256)
  }
})

test('fixing one attachment leaves exactly the other T74 control, together they restore the reference',()=>{
  for(const [name,arm] of Object.entries({S30:'F',R:'R',C02:'A',C20:'B',C09:'R',C12:'R',C32:'R'})){
    const observed=get('fixed',name)
    assert.deepEqual(columns(observed),columns(source.find(r=>r.arm===arm)),name)
    for(const unit of ['72','73','1342177284']){
      const ref=unit==='1342177284'?(arm==='A'||arm==='F'):(arm==='B'||arm==='F')
      assert.deepEqual(shots('fixed',name,unit).map(pose),shots('fixed',ref?'S30':'R',unit).map(pose))
    }
  }
  for(const id of ['72','73']){
    const [init,end]=shots('fixed','R',id).map(pose)
    for(const p of ['S30','C01','C03']){
      const trial=shots('fixed',p,id).map(pose)
      assert.deepEqual(trial[0],init)
      assert.deepEqual(trial[1].slice(0,3),end.slice(0,3))
      assert.notDeepEqual(trial[1].slice(3),end.slice(3))
    }
  }
})

test('changed entry intervals account for every reported difference and exclude the extra view from state counts',()=>{
  const keys=new Set()
  for(const delta of changes){
    assert.ok(get(delta.field,delta.proposal))
    assert.equal(delta.kind,'e')
    assert.ok(['00000048','00000049','50000004'].includes(delta.key))
    if(delta.field!=='fixed')assert.equal(delta.key,'50000004')
    assert.ok(+delta.first>=5&&+delta.first<=+delta.last&&+delta.last<=73)
    for(let i=+delta.first;i<=+delta.last;i++){
      const label=[delta.field,delta.proposal,delta.key,i].join(' ')
      assert.ok(!keys.has(label))
      keys.add(label)
    }
  }
  for(const row of runs){
    const selected=changes.filter(r=>r.field===row.field&&r.proposal===row.proposal)
    const n=new Set(selected.map(r=>r.key))
    assert.equal(row.affected_keys,String(n.size))
    const ticks=new Set()
    let count=0
    for(const {first,last} of selected)for(let i=+first;i<=+last;i++){ticks.add(i);count++}
    const state=[...ticks].filter(t=>t<=72).sort((a,b)=>a-b)
    assert.equal(row.entries_diff,String(count))
    assert.equal(row.view_diff,String(ticks.size))
    assert.equal(row.first_beat,String(state[0]??'-'))
    assert.equal(row.last_beat,String(state.at(-1)??'-'))
    assert.equal(row.state_diff_60,String(state.filter(t=>t<=60).length))
    assert.equal(row.later_state_diff,String(state.filter(t=>t>60).length))
    const control=get(row.field,'R')
    for(const field of ['states_sha256','views_sha256','entries_sha256'])
      assert.equal(row[field]===control[field],count===0)
    assert.equal(row.check50===control.check50,!ticks.has(50))
  }
})

test('every measured beam agrees on orientation for the three combined trials, position varies with field',()=>{
  assert.equal(positions.length,12+11*6+3*16+8*8)
  const cases={
    turns:{C02:0,C09:3,C12:8,C32:8},
    validation:{C09:1,C12:3,C32:8},
    reserve:{C32:5}
  }
  for (const [name,proposals] of Object.entries(cases)){
    const parents=shots(name,'R','57')
    const refs=shots(name,'R')
    const ticks=['11','18','25','32','39','46','53','60']
    assert.deepEqual(parents.map(r=>r.tick),ticks)
    assert.deepEqual(refs.map(r=>r.tick),ticks)
    for(const [id,matched] of Object.entries(proposals)){
      const observed=shots(name,id)
      assert.deepEqual(observed.map(r=>r.tick),ticks)
      let hits=0
      for(const [i,shot] of observed.entries()){
        const a=pose(shot),b=pose(refs[i])
        if(id!=='C02')assert.deepEqual(a.slice(3),b.slice(3))
        if(a.every((v,j)=>v===b[j]))hits++
      }
      assert.equal(hits,matched)
    }
  }
})

test('three fresh X positions differ by one binary32 step even though both scheduled checks agree with this field',()=>{
  const f=get('reserve','C32'),r=get('reserve','R')
  assert.equal(f.checks_sha256,r.checks_sha256)
  assert.equal(f.state_diff_60,'23')
  const ref=shots('reserve','R').map(pose)
  const authored=shots('reserve','C32').map(pose)
  const diffs=[]
  for(const [i,p] of authored.entries()){
    assert.deepEqual(p.slice(1),ref[i].slice(1))
    const ulp=2**(Math.floor(Math.log2(ref[i][0]))-23)
    diffs.push((p[0]-ref[i][0])/ulp)
  }
  assert.deepEqual(diffs,[0,-1,-1,0,0,-1,0,0])
})
