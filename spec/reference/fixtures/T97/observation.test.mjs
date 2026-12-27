import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import audit from './audit.json' with {type:'json'}
import observed from './observation.json' with {type:'json'}
import {classify,plan} from './phase.mjs'

const {rows}=observed
const {base}=plan

test('link the earlier removal and child comparison before the three shifts',()=>{
  const prior=file=>{
    const table=readFileSync(new URL('../T91/'+file+'.tsv',import.meta.url),'utf8')
      .trimEnd().split(/\r?\n/).map(line=>line.split('\t'))
    const keys=table.shift()
    const hits=table.filter(r=>r[0]==='pqueue'&&r[1]==='child')
    assert.equal(hits.length,1)
    return Object.fromEntries(keys.map((k,i)=>[k,hits[0][i]]))
  }
  const r=prior('removals'), t=prior('timing')
  assert.equal(r.erasures,base.erase.join(','))
  assert.equal(r.credit,base.erase.map(x=>x+1).join(','))
  assert.equal(r.inventory,r.erasures)
  assert.equal(r.offers,r.erasures)
  assert.equal(t.checks,plan.historical.unequal.join(','))
  assert.equal(t.reads,plan.origins.child)
  assert.deepEqual([+t.moved,+t.worked,+t.split],[base.move,base.work,base.split])
  assert.equal(base.erase.indexOf(plan.probe)+1,11)
  assert.deepEqual(classify(rows.slice(0,2)).predicted,observed.held)
  assert.deepEqual(observed.held,{erasure:[250]})
  assert.deepEqual(classify(rows),{
    remaining:['erasure'], rejectedAt:{credit:'T91',persistent:'q134',either:'q135'},
    stop:false,next:null,predicted:null,
  })
})

test('check attribution and state and packet differences independently of exit code',()=>{
  assert.equal(rows.length,3)
  assert.equal(new Set(rows.map(r=>r.replay)).size,3)
  for(const [i,r] of rows.entries()) {
    assert.match(r.replay,/^[0-9a-f]{64}$/)
    assert.equal(r.serverStates,base.stop+1)
    assert.equal(r.samples,351)
    assert.deepEqual(r.paid.map(Number),base.finalCredit)
    assert.deepEqual(r.stored.map(Number),base.finalStores)
    const checks=i===2?[250]:[]
    assert.deepEqual(r.unequal,checks)
    const change={first:113,count:1},same={first:null,count:0}
    assert.deepEqual(r.changed,{state:change,views:change,lanes:{e2:{first:113,count:14}},
      checks:i===2?{first:250,count:1}:same,stateTail:same,checksTail:same,viewsTail:same,
      army:same,counts:same,offer:same,action:same,paid:same,stored:same})
    for (const arm of ['reference','empty','child']) {
      const errors=arm==='child'?checks.length:0
      assert.deepEqual(r.arms[arm],{code:errors,markers:plan.origins[arm],order:base.split,
        initialFaults:1,mismatches:errors})
    }
    const separate=audit.rs[i]
    for(const k of ['id','phase','move','work','unequal']) assert.deepEqual(r[k],separate[k])
    assert.deepEqual(separate.remaining,classify(rows.slice(0,i+1)).remaining)
    assert.equal(separate.preceding,r.erase.filter(t=>t<=plan.probe).at(-1))
    assert.equal(r.erase.indexOf(separate.preceding)+1,separate.ordinal)
    assert.deepEqual([separate.first,separate.last],[r.erase[0],r.erase.at(-1)])
    assert.equal(separate.readerStates,separate.advances+3)
    assert.equal(separate.positions[0],r.firstReport)
    assert.equal(separate.positions.length,r.checks.length)
    for(const [j,tick] of r.checks.entries()){
      const position=separate.positions[j]
      assert(position>=tick&&position<=separate.advances)
      if(j)assert(position>=separate.positions[j-1])
    }
  }
  assert.equal(audit.rs[2].positions[5],254)
})

test('reconstruct all 45 pair windows and count both sides of each shutdown',()=>{
  const totals={packets:0,entries:0,states:0,checks:0,shared:0,sharedEntries:0,extra:0,extraEntries:0}
  for(const item of audit.rs){
    const counts={pairs:0,shared:0,entries:0,extraPackets:0,extraEntries:0}
    const pair=(a,b)=>{
      const length=Math.min(a[0],b[0])
      const sharedEntries=Math.min(a[1],b[1])
      return [length,sharedEntries,a[0]-length,a[1]-sharedEntries,b[0]-length,b[1]-sharedEntries]
    }
    const readers=[]
    assert.deepEqual(item.metrics.map(v=>v.arm),['reference','empty','child'])
    for(const m of item.metrics) {
      const [first,second]=[0,1].map(i=>[m.packets[i],m.entries[i]])
      for(const [p,e] of [first,second]){
        assert(p>=item.readerStates&&e>p)
        totals.packets+=p
        totals.entries+=e
        totals.states+=item.readerStates
        totals.checks+=base.liveChecks.length
      }
      assert.deepEqual(pair(first,second),m.observer)
      assert.deepEqual(pair(readers[0]??first,first),m.control)
      readers.push(first,second)
    }
    for(const [i,r] of readers.entries()) for(const s of readers.slice(i+1)){
      const [n,e,l,a,t,b]=pair(r,s)
      counts.pairs++
      counts.shared+=n
      counts.entries+=e
      counts.extraPackets+=l+t
      counts.extraEntries+=a+b
      assert.equal(a+b,2*(l+t))
    }
    assert.deepEqual(counts,item.all)
    totals.shared+=counts.shared
    totals.sharedEntries+=counts.entries
    totals.extra+=counts.extraPackets
    totals.extraEntries+=counts.extraEntries
  }
  assert.deepEqual(totals,audit.totals)
})
