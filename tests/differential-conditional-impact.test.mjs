import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { familyCases,generate } from '../tools/differential/cases.mjs'

for(const [prefix,unit,cap,field,pin] of [
  ['fold','ual0303',500,'flat','278af1f1cc074cc480b5f81a3c0622615763bd16dc0c1eb452fb2146aa8933e3'],
  ['trail','ura0302',450,'beach','f6153bc6bb80c292ce94c9928404ddd7da8271be1802b572b0c533e943d7b8d8']
]){
  test('T437 '+unit+' preserves the paired inputs over all seventeen timer variations',()=>{
    const pilot=familyCases(prefix+'Pilot'),more=familyCases(prefix+'Timers')
    assert.deepEqual([pilot.length,more.length],[4,30])
    const plans=[...pilot,...more],jobs=plans.map(p=>generate(p).job)
    assert.equal(hash('sha256',JSON.stringify(jobs.map(j=>[j.id,j.digest]))),pin)
    for(const [i,plan] of plans.entries()){
      const {id,probe,digest,...inputs}=jobs[i]
      assert.deepEqual([unit,cap,field,437,Math.floor(i/2),Boolean(i%2)],
        [inputs.unit,inputs.cap,inputs.field,inputs.seed,inputs.prelude,probe])
      if(probe){
        const {id:other,probe:quiet,digest:marker,...baseline}=jobs[i-1]
        assert.equal(other.slice(0,-1),id.slice(0,-1))
        assert.equal(quiet,false)
        assert.notEqual(digest,marker)
        assert.deepEqual(inputs,baseline)
      }
      if(prefix==='fold'){
        assert.deepEqual(inputs.route,[0,4,5,9,10,13,14])
        assert.deepEqual(inputs.clips.map(c=>c.group),[86,87,88])
        assert.equal(inputs.carrier,'ura0104')
      }else{
        assert.deepEqual(inputs.parents,[-1,0,0,0,0])
        assert.equal(inputs.y,12.5)
      }
      for(const change of [{prelude:17},{prelude:-1},{id:id+'x'},{seed:421},
        {unit:'ura0401'},{field:field==='flat'?'beach':'flat'}]){
        assert.throws(()=>generate({...plan,...change}))
      }
    }
  })
}

const dir=new URL('../spec/reference/fixtures/T437/',import.meta.url)
function table(path) {
  const [head,...rows]=readFileSync(new URL(path+'.tsv',dir),'utf8').trimEnd().split(/\r?\n/)
  const names=head.split('\t')
  return rows.map(row=>{
    const cells=row.split('\t')
    assert.equal(cells.length,names.length,path)
    return Object.fromEntries(names.map((key,i)=>[key,cells[i]]))
  })
}

test('T437 selected all 23 points with a lifetime draw only below the surface',()=>{
  const paths=new Map(table('observations/coverage').map(row=>[row.unit+'/'+row.slot,row]))
  const count=new Map()
  let shallow=0, above=0
  for(const name of ['fold','legs','trail','exhaust']){
    const slots=table(name+'/timer-order')
    const unit=['fold','legs'].includes(name)?'ual0303':'ura0302'
    for(const row of slots){
      const key=unit+'/'+row.slot
      assert.equal(paths.get(key).route,row.route)
      count.set(key,1+(count.get(key)??0))
      const depth=Buffer.from(row.depth,'hex').readFloatBE()
      assert(Number.isFinite(depth)&&depth<=1)
      const wet=depth>=0
      assert.equal(row.side,wet?'shallow':'above')
      assert.equal(+row.scaleDraw,+row.selectorDraw+1)
      assert.equal(row.lifetimeDraw,wet?String(+row.selectorDraw+2):'-')
      assert.equal(+row.waitDraw,+row.selectorDraw+(wet?3:2))
      if(wet)shallow++
      else above++
    }
    for(const row of table(name+'/through-cap')){
      assert.equal(+row.states,+row.cap+1)
      assert.equal(+row.checks,Math.floor(+row.cap/50)+1)
      assert.equal(row.differences,'-')
    }
  }
  assert.deepEqual([count.size,above,shallow],[23,87,49])
  for(const [key,row] of paths)assert.equal(count.get(key),+row.timers,key)
})

test('T437 held cargo and aircraft impacts preserve the recording across corrections',()=>{
  const trials=table('trials')
  const arm=name=>trials.filter(row=>row.arm===name)
  const base=arm('sim-97'), fixed=arm('k')
  const count=(rows,key)=>rows.reduce((n,row)=>n+Number(row[key]),0)
  assert.equal(base.length,68)
  assert.deepEqual(['live','ordered','badStates','badChecks','badEntries'].map(k=>count(base,k)),
    [34,21,7662,160,14444])
  assert.deepEqual(fixed.map(row=>row.id),base.map(row=>row.id))
  const jobs=new Map(['foldPilot','trailPilot','foldTimers','trailTimers']
    .flatMap(name=>familyCases(name)).map(plan=>generate(plan).job).map(job=>[job.id,job]))
  for(const row of trials){
    const old=base.find(item=>item.id===row.id)
    assert.equal(row.script,jobs.get(row.id).digest)
    for(const key of ['native','manifest','kit','states','checks','entries'])assert.equal(row[key],old[key])
    assert.equal(+row.missing,0)
    if(row.arm==='k'){
      assert.deepEqual([+row.live,+row.ordered,+row.desyncs],[1,1,0])
      assert.deepEqual([+row.badStates,+row.badChecks,+row.badViews,+row.badEntries,+row.badEvents],[0,0,0,0,0])
    }
  }
  const exposed=base.find(row=>row.id==='air-water-437-ura0302-0-p')
  assert.deepEqual([exposed.stage,+exposed.slot,+exposed.firstEvent,+exposed.firstState,+exposed.firstCheck],
    ['read',2,11,19,50])
  assert.equal(count(arm('f'),'ordered'),2)
  assert.equal(count(arm('h'),'ordered'),4)
  assert.equal(count(fixed,'strict'),0)
})
