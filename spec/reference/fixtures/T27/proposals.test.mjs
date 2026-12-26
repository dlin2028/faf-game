import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { records } from '../../audit.mjs'

const file = name => readFileSync(new URL(name+'.tsv',import.meta.url),'utf8')
const table = name => records(file(name),name)
const rows = table('proposals')
const campaigns = table('../T25/sim-8').filter(x=>x.fixture==='T03'||/^matrix-(ai-\w+|n[2-8])$/.test(x.trial))
const setup = new Map(table('../T04/runs').map(x=>[x.test,x]))
const models = new Map(table('outcomes/models').map(x=>[x.model,x.sha256]))
const pair = table('origin/models').find(x=>x.model==='F5W')
models.set('F5',pair.model_sha256)
const compact=table('compact')
const latest=table('compact/models').find(x=>x.model==='F6W')
models.set('F6',latest.model_sha256)
models.set('F8','6ee40ccfcb0c166ae5340c5e0048666ae64a3e75ca7577bfcbfdb3c89a8a29f5')
const offaxis=table('offaxis')
models.set('F7','f14ba17fb7960abd4f2f810c5321ac47426a67c2f829c7633fc62ae2059f735e')
const names = ['F1','F2','F3','F4','F5']
const total = (set,key) => set.reduce((s,r)=>s+Number(r[key]),0)

function interval(row,base,type) {
  const live = Number(type==='state'?base.live_beats:base.live_checks)
  const step = type==='state'?1:50
  const number = key=>{
    const value=row[type+'_'+key]
    assert.match(value,/^(0|[1-9]\d*)$/)
    return Number(value)
  }
  const n=number('samples'),diff=number('different'),missing=number('missing')
  assert.equal(missing,Math.max(0,live-n))
  assert.equal(number('tail'),Math.max(0,n-live))
  assert(diff<=live && missing<=diff)
  const earlier=+base['different_'+type+'s'] + +base['missing_'+type+'s']
  assert.equal(diff,earlier+number('lost')-number('fixed'))
  assert(number('fixed')<=earlier && number('lost')<=live-earlier)
  assert(number('changed')>=number('fixed')+number('lost'))
  assert(number('changed')<=earlier+number('lost'))
  const first=row[type+'_first']
  if(!diff) assert.equal(first,'-')
  else {
    assert.match(first,/^[1-9]\d*$/)
    assert.equal(Number(first)%step,0)
    assert(Number(first)/step<=live-diff)
  }
}

function check(data,designs=names) {
  assert.equal(data.length,40*designs.length)
  assert.equal(campaigns.length,20)
  const ids=new Map(data.map(r=>[[r.proposal,r.trial,r.arm].join('/'),r]))
  assert.equal(ids.size,data.length)
  for(const name of designs) for(const arm of ['model','full']) for(const control of campaigns) {
    const {trial}=control
    const r=ids.get([name,trial,arm].join('/'))
    assert.ok(r)
    const expected=trial==='completea'?1:setup.get(trial).slot_factions.split(',').indexOf('3')
    const paired=['F5','F6','F7','F8'].includes(name)&&arm==='full'
    assert.equal(r.army,String(expected))
    assert.equal(r.loaded,String(expected!==-1))
    assert.equal(r.walk_loaded,String(paired && expected!==-1 && !trial.startsWith('matrix-n')))
    assert.equal(r.model_sha256,models.get(name))
    assert.equal(r.walk_override,paired?pair.walk_sha256:'-')
    assert.equal(r.replay_sha256,control.replay_sha256)
    assert.equal(r.exit,+r.native_mismatches?'1':'0')
    interval(r,control,'state')
    interval(r,control,'check')
    assert.equal(+r.check_samples,Math.ceil(+r.state_samples/50))
    if(expected===-1) assert.equal(+r.state_different + +r.check_different,0)
    if(trial==='completea'){
      assert.equal(+r.end+3,+r.state_samples)
      assert.equal(r.state_first,'62')
      assert.equal(r.check_first,'100')
      assert(+r.state_missing>0)
    } else {
      assert.equal(r.end,'-')
      assert.equal(+r.state_missing + +r.check_missing,0)
    }
  }
}

test('T27 compares every frozen model on the same nineteen starts and one full recording',()=>{
  check(rows)
  const hash=createHash('sha256').update(file('proposals').replaceAll('\r\n','\n')).digest('hex')
  assert.equal(hash,'230c7676eeb80702308c8b31acce862426a4db9c01a6371bcdecb077c098d834')
})

test('stationary improvements do not pass a long game or the six remaining AI cases',()=>{
  const complete=rows.filter(r=>r.arm==='full')
  assert.deepEqual(complete.filter(r=>r.trial==='completea').map(r=>+r.end),[5747,5739,5739,5747,5851])
  for(const [i,name] of names.entries()) {
    const short=complete.filter(r=>r.proposal===name && r.trial!=='completea')
    assert.equal(short.filter(r=>r.state_first==='-'&&r.check_first==='-').length,[7,13,13,7,13][i])
    assert.equal(total(short,'state_different'),[3432,3120,3120,3252,3120][i])
    assert.equal(total(short,'check_different'),[69,63,63,66,63][i])
  }
  assert.equal(total(rows,'state_lost')+total(rows,'check_lost'),0)
  const last=complete.filter(r=>r.proposal==='F5'&&r.trial!=='completea')
  for(const [first,names] of [['1',['adaptive','random','techcheat']],['61',['medium','tech','turtlecheat']]]) {
    assert.deepEqual(last.filter(r=>r.state_first===first).map(r=>r.trial),names.map(x=>'matrix-ai-'+x))
  }
})

test('the compact change retains every tested start through 60, with six later failures',()=>{
  assert.equal(latest.walk_sha256,pair.walk_sha256)
  check(compact,['F6'])
  assert.equal(createHash('sha256').update(file('compact').replaceAll('\r\n','\n')).digest('hex'),
    '077105ed07925be0065d14d956c4a6e7b2ff9244916ba977727922cf94764e3e')
  const full=compact.filter(r=>r.arm==='full'&&r.trial!=='completea')
  const failed=full.filter(r=>r.state_first!=='-'||r.check_first!=='-')
  assert.equal(failed.length,6)
  assert(failed.every(r=>r.state_first==='61'&&r.check_first==='100'&&r.trial.startsWith('matrix-ai-')))
  assert.equal(total(full,'state_different'),2940)
  assert.equal(total(full,'check_different'),60)
  assert.equal(total(compact,'state_lost')+total(compact,'check_lost'),0)
})

test('reject incomplete inputs or unearned observations',()=>{
  assert.throws(()=>check(rows.slice(1)))
  for(const changes of [
    {model_sha256:models.get('F2')},{army:'-1'},{loaded:'false'},{walk_loaded:'true'},
    {walk_override:pair.walk_sha256},{replay_sha256:'0'.repeat(64)},{check_first:'1'},
    {state_different:'0'},{state_missing:'0'},{state_fixed:'0'},{end:'-'},{exit:'0'},
    {check_lost:'1'},{state_samples:'0'},{state_first:'-'}
  ]) assert.throws(()=>check([{...rows[0],...changes},...rows.slice(1)]))
})

function checkDelta(delta,previous,current,modelGain,fullGain) {
  assert.equal(delta.length,80)
  assert.equal(new Set(delta.map(x=>[x.trial,x.arm,x.stream].join('/'))).size,80)
  const pick=(list,r)=>list.find(x=>x.trial===r.trial && x.arm===r.arm)
  for(const d of delta){
    assert.deepEqual([d.from,d.to],[previous[0].proposal,current[0].proposal])
    assert.ok(['state','check'].includes(d.stream))
    const clip=r=>Math.min(+d.live,+r[d.stream+'_samples'])
    const a=pick(previous,d), b=pick(current,d)
    assert.equal(+d.common,Math.min(clip(a),clip(b)))
    assert.equal(+d.added,clip(b)-Number(d.common))
    assert.equal(+d.removed,clip(a)-Number(d.common))
    assert.equal(+d.missing_both,+d.live-Math.max(clip(a),clip(b)))
    assert.equal(+d.prior,+d.still_changed + +d.same_change + +d.restored)
    assert.equal(+d.next,+d.still_changed + +d.same_change + +d.lost)
    for(const [row,part,extra] of [[a,'prior','removed'],[b,'next','added']]){
      const observed=+row[d.stream+'_different']-Number(row[d.stream+'_missing'])
      assert.ok(observed>=+d[part] && observed<= +d[part]+Number(d[extra]))
    }
  }
  for (const arm of ['model','full']) {
    const t=delta.filter(d=>d.arm===arm && d.trial!=='completea')
    const [states,checks]=arm==='model'?modelGain:fullGain
    assert.equal(t.length,38)
    assert.equal(total(t,'lost'),0)
    assert.equal(total(t.filter(x=>x.stream==='state'),'restored'),states)
    assert.equal(total(t.filter(x=>x.stream==='check'),'restored'),checks)
  }
}

test('the fixed seat moves some disagreements later and retains regressions',()=>{
  check(offaxis,['F7'])
  const delta=table('offaxis-delta')
  for(const [name,pin] of [
    ['offaxis','bb7c88e02b7cd1e071fa1386ea7b62f11792843d7c3efa14f03a21be4a776973'],
    ['offaxis-delta','1ae225d2113e79c1b75f07984ea7a55330768eac7f51be6d5f70c291d8dbb8d8']
  ]) assert.equal(createHash('sha256').update(file(name).replaceAll('\r\n','\n')).digest('hex'),pin)
  checkDelta(delta,compact,offaxis,[1077,21],[1077,21])
  const failed=offaxis.filter(r=>r.arm==='full' && r.trial!=='completea' && r.state_first!=='-')
  assert.equal(failed.length,6)
  assert.equal(total(failed,'state_different'),1863)
  assert.equal(total(failed,'check_different'),39)
  assert.deepEqual(failed.filter(r=>r.check_first==='450').map(x=>x.trial),
    ['matrix-ai-medium','matrix-ai-tech','matrix-ai-turtlecheat'])
  const long=delta.filter(d=>d.trial==='completea')
  assert.deepEqual(long.map(d=>+d.lost),[0,1,0,0])
  assert.deepEqual(offaxis.filter(r=>r.trial==='completea').map(d=>+d.end),[10611,6423])
})

test('the second trim corrects three AI starts while preserving all earlier full-stream matches',()=>{
  const trim=table('trim'),delta=table('trim-delta')
  check(trim,['F8'])
  checkDelta(delta,compact,trim,[2820,56],[1473,30])
  checkDelta(table('trim-f7-delta'),offaxis,trim,[1743,35],[396,9])
  for(const [name,pin] of [
    ['trim','c32387e7bac9da00151799924731e6f14f9cf872f4bb078510d9f278f84bd2cf'],
    ['trim-delta','05c315c264ea9ee4e132e3f3c36ac961688f09926fb3e530454f00fcfc404613'],
    ['trim-f7-delta','6797f9ae500c4237e6d0d3d7ac5de55a5086fb4ea9719c3051d5ee3e88f499f6']
  ]) assert.equal(createHash('sha256').update(file(name).replaceAll('\r\n','\n')).digest('hex'),pin)
  const short=trim.filter(r=>r.trial!=='completea')
  const failed=short.filter(r=>r.arm==='full'&&r.state_first!=='-')
  assert.deepEqual(failed.map(r=>r.trial),['adaptive','random','techcheat'].map(k=>'matrix-ai-'+k))
  assert.ok(failed.every(r=>r.state_first==='62'&&r.check_first==='100'))
  assert.equal(total(failed,'state_different'),1467)
  assert.equal(total(failed,'check_different'),30)
  assert.deepEqual(short.filter(r=>r.arm==='model'&&r.state_first!=='-').map(r=>[r.trial,r.state_first]),[['matrix-ai-techcheat','399']])
  const long=delta.filter(d=>d.trial==='completea')
  assert.deepEqual(long.map(d=>+d.lost),[9,0,0,0])
  assert.deepEqual(long.map(d=>+d.restored),[2531,51,0,0])
  assert.deepEqual(trim.filter(r=>r.trial==='completea').map(d=>+d.end),[10611,6423])
})
