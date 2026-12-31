import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { decode, table } from './helpers/weapon-models.mjs'

const rows=name=>table('T500/'+name)
const byId=list=>new Map(list.map(row=>[row.id,row]))
const attempts=Map.groupBy(rows('trials'),r=>r.layer)
const count=(arm,k)=>attempts.get(arm).reduce((n,row)=>n+Number(row[k]),0)
const actor=(n,role='p')=>'cargo-422-url0303-'+n+'-'+role

test('T500 keeps one rider, seat and recording across each intervention',()=>{
  const plan=['cargoCybran','cargoCybranThree'].flatMap(name=>familyCases(name))
  const ids=byId(rows('identity')), logs=byId(rows('native')), events=byId(rows('visits'))
  assert.equal(plan.length,6)
  assert.equal(ids.size,6)
  const original=byId(attempts.get('sim106').map(r=>({...r,id:r.case})))
  for(const trial of plan){
    const {job}=generate(trial)
    const id=actor(job.prelude,trial.probe?'p':'a')
    assert.equal(job.id,id)
    assert.equal(job.digest,ids.get(id).scriptSHA256)
    assert.equal(job.digest,logs.get(id).scriptSHA256)
    assert.equal(ids.get(id).recordingSHA256,logs.get(id).nativeSHA256)
    assert.equal(original.get(id).missing,logs.get(id).missing)
    assert.deepEqual(job.route,Array.from({length:24},(_,i)=>i))
    assert.deepEqual(job.clips.map(r=>[r.group,r.role]),[[256,'death'],[257,'death'],[258,'fold']])
    const v=events.get(id)
    assert.deepEqual([v.seat,+v.attached,+v.detached],['Attachpoint_Lrg_01',41,250])
    assert.equal(v.groups,job.prelude===3?'256,258':'257,258')
    ids.delete(id)
  }
  assert.equal(ids.size,0)
  const comparisons=rows('through-cap')
  assert.equal(comparisons.length,3)
  for(const r of comparisons){
    assert.deepEqual([+r.states,+r.views,+r.checks,r.differences],[501,501,11,'-'])
    for(const suffix of ['-a','-p'])assert.equal(original.get(r.id+suffix).entries,r.entries)
  }
})

test('T500 distinguishes the two live failures from diagnostic-only attachment differences',()=>{
  const changes=attempts.get('sim106')
  assert.equal(changes.length,6)
  for(const r of changes){
    const n=+r.case.split('-').at(-2)
    assert.deepEqual([+r.stateDiff,+r.checkDiff,r.firstState,r.firstCheck],{
      0:[0,0,'-','-'],1:[226,4,'273','300'],3:[227,5,'274','300']
    }[n])
    assert.equal(r.stateDiff,r.viewDiff)
    assert.equal(r.stateDiff,r.entryDiff)
  }
  assert.equal(count('sim106','nativeDiff'),17)
  assert.equal(count('sim106','markerDiff'),22330)
  for(const [arm,qty,live,readings] of [
    ['sim106',6,2,22330],['root',2,2,7475],['fold',4,2,12778],
    ['death',4,4,12625],['both',4,4,10007],['motion',6,6,1428],['active',6,6,0]
  ]){
    assert.equal(attempts.get(arm).length,qty)
    assert.equal(count(arm,'live'),live)
    assert.equal(count(arm,'markerDiff'),readings)
    assert.equal(count(arm,'strict'),0)
  }
  assert.equal(count('active','ordered'),6)
  assert.equal(count('active','nativeDiff'),0)
  assert.equal(count('fold','stateDiff'),452)
  const files=Map.groupBy(rows('files'),r=>r.layer)
  const digests={
    'root': 'd283a189654742230c32865bb2641836b73a49821a6e966653bc5a443bcc00b4',
    'death': 'd5d688c1962a086d7f1d6d2a2ea3eee62997455caaf62c5fc3aa54563efbb83f',
    'fold': 'e19859c1b681246a3bb8aa17817df726ca4eef677665fe619efe21e7da45e7b4',
    'both': 'c3ab9af1d54e49def91ef435d6fdfdd629c817dac5182565df35222d05be387d',
    'motion': '3882cc0f6c3386fbba1825876214b561af487be722597954043657df9876783e',
    'active': 'a609808e601f96a9fdb22e142bcb366706e2aa608c2411ce32a48934b0d5cb06'
  }
  for(const [label,pin]of Object.entries(digests)){
    const parts=files.get(label).map(r=>[r.path,+r.bytes,r.sha256])
    assert.equal(hash('sha256',JSON.stringify(parts)+'\n'),pin)
  }
})

const draws=Map.groupBy(rows('helper-draws'),r=>r.id+'/'+r.side)
const pair=(n,name)=>rows(name).filter(r=>r.id===actor(n))
const compare=(n,name,key)=>new Set(pair(n,name).map(r=>r[key])).size===1

test('T500 computes the branch from the unshifted position and preserves helper order',()=>{
  const timers=rows('water')
  assert.equal(timers.length,24)
  for(const r of timers){
    const group=draws.get(r.id+'/'+r.side)
    const read=(seq,fn,min,max)=>{
      const d=group[+seq-1]
      assert.deepEqual([d.tick,d.helper,d.ordinal],[r.tick,fn,seq])
      assert.deepEqual(decode(d.lowBits+' '+d.highBits),[Math.fround(min),Math.fround(max)])
      return decode(d.valueBits)[0]
    }
    const depth=Math.fround(decode(r.surface)[0]-decode(r.measuredXYZ)[1])
    assert.equal(depth,decode(r.depth)[0])
    assert.equal(depth<0?'above':depth<1?'shallow':'other',r.derivedSide)
    assert.equal(read(r.draw,'GetRandomInt',0,23),+r.slot)
    assert.equal(+r.scaleDraw,+r.draw+1)
    assert.equal(read(r.scaleDraw,'GetRandomFloat',0.25,0.5),decode(r.scale)[0])
    if(depth<0)assert.equal(r.lifeDraw,'-')
    else{
      assert.equal(+r.lifeDraw,+r.scaleDraw+1)
      assert.equal(read(r.lifeDraw,'GetRandomInt',50,200),+r.lifetime)
    }
    assert.equal(+r.waitDraw,+r.scaleDraw+(depth<0?1:2))
    assert.equal(read(r.waitDraw,'GetRandomFloat',0.4,1),decode(r.wait)[0])
  }
  const crossing=pair(1,'water').filter(r=>r.tick==='270')
  assert.deepEqual(crossing.map(r=>r.path),['0/3/8/13','0/3/8/13'])
  assert.deepEqual(crossing.map(r=>decode(r.measuredXYZ)[1]),[12.138906478881836,11.842609405517578])
  assert.equal(crossing[0].offsetXYZ,crossing[1].offsetXYZ)
  assert.deepEqual(crossing.map(r=>r.lifetime),['-','90'])
})

test('T500 localizes helper drift independently of root motion',()=>{
  const key=d=>[d.tick,d.helper,d.lowBits,d.highBits,d.valueBits].join('/')
  for(const [n,prefix] of [[0,49],[1,20],[3,48]]){
    const a=draws.get(actor(n)+'/reference'),b=draws.get(actor(n)+'/sim106')
    assert.deepEqual(a.slice(0,prefix).map(key),b.slice(0,prefix).map(key))
    if(n===0)assert.equal(a.length+b.length,98)
    else assert.notEqual(a[prefix].helper,b[prefix].helper)
    for(const [i,r] of pair(n,'reattach').entries()){
      const perturbation=[a,b][i][+r.accelerationDraw-1]
      assert.equal(perturbation.tick,r.rootTick)
      assert.equal(perturbation.valueBits,r.perturbation)
    }
    assert.equal(compare(n,'sinkers','measuredXYZ_WXYZ'),n!==3)
    assert.equal(compare(n,'reattach','measuredRootXYZ'),n!==3)
    assert.equal(compare(n,'reattach','perturbation'),n!==1)
    assert.equal(compare(n,'reattach','measuredBodyXYZ_WXYZ'),true)
  }
})
