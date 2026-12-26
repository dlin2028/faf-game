import test from 'node:test'
import assert from 'node:assert/strict'
import { audit,load } from './audit.mjs'
import { advanceLimit } from './checks.mjs'

const data=load()
test('historical failures keep their separate verdicts and the new three-arm captures keep all failures',()=>{
  const {nativeRejects,gated}=audit(data)
  assert.equal(gated,8)
  assert.deepEqual(nativeRejects,['pinned-50','pinned-51','off-51','pinned-99','off-99'])
})

const at=(rows,id)=>rows.find(r=>r.test===id)
const changes={
  'end 49 followed by advance 51 with a consistent tail':d=>{
    Object.assign(at(d.native,'gate-49'),{advances:'51',tail_states:'4'})
  },
  'natural end followed by an advance past its final ceiling':d=>at(d.native,'gate-28000').advances='4101',
  'arbitrary alternative producer':d=>d.meta.tool.binary='f'.repeat(64),
  'missing object set':d=>delete d.meta.tool.objects,
  'missing match inputs':d=>d.meta.commandPins=[],
  'replaced match input':d=>d.meta.commandPins[0].match='a'.repeat(64),
  'reversed field identities':d=>d.meta.commandPins.reverse(),
  'swapped source identity':d=>d.meta.sources['moho/sim/SimDriver.cpp']=d.meta.tool.changed.driver,
  'flag-off failure relabelled':d=>at(d.native,'off-51').strict='true',
  'new producer called original':d=>d.meta.tool.binary=d.meta.commandPins[0].pins[0].sha256,
  'hidden earlier rejection':d=>d.positions.find(r=>r.status==='missing').status='pass',
  'invented observation beyond reader tail':d=>d.positions.find(r=>r.field==='A43').reader='available',
  'lost genuine tail agreement':d=>d.positions.find(r=>r.field==='A39').reader='-',
  'startup after advance':d=>at(d.native,'gate-49').lags='1',
  'missing publication':d=>at(d.native,'gate-99').advances='99',
  'released past next checkpoint':d=>at(d.native,'gate-100').advances='151',
  'last check after closing advance':d=>at(d.native,'gate-50').prior=at(d.native,'gate-50').advances,
  'unchecked terminal receipt':d=>at(d.native,'gate-28000').waited='-',
  'changed bounded sequence':d=>at(d.native,'gate-101').states_sha256=at(d.native,'gate-50').states_sha256,
  'wrong reader registry':d=>at(d.native,'gate-575').registry='5333',
  'extra terminal frame':d=>d.outcomes[0].frames++,
  'changed losing result':d=>d.outcomes[0].results='victory 10,victory 10',
  'lost warning':d=>d.warnings[0].preferences='0'
}
for(const [name,alter] of Object.entries(changes)){
  test('reject '+name,()=>{
    const copy=structuredClone(data)
    alter(copy)
    assert.throws(()=>audit(copy),assert.AssertionError)
  })
}

const ceiling=d=>d<0?0:advanceLimit(d)
test('abstract order over five periods includes every end residue and every allowed issue horizon',()=>{
  // D consumed, S completely dispatched, I issued. No digest or command bytes are generated here.
  const residues=new Set()
  for(let d=0;d<250;d++){
    residues.add(d%50)
    for(let s=d;s<=ceiling(d);s++){
      for(let i=s;i<=ceiling(d);i++){
        // Any further issue is bounded by the same ceiling until the next dequeue.
        if(s<i && (s+1)%50===0) assert.equal(i,s+1)
        if(s>d) {
          assert(i<=ceiling(d+1))
          // The consumer can stop at D. Even if queued work runs to I the next feedback cannot be recorded.
          assert(s>=d+1&&i<=d+50)
          assert.equal(Math.floor((s-1)/50),Math.floor(d/50))
          assert.equal(Math.floor((i-1)/50),Math.floor(d/50))
        } else assert(ceiling(d)>=d+1)
      }
    }
  }
  assert.equal(residues.size,50)
})

test('fixed timing does not enforce a checkpoint barrier even at zero lead',()=>{
  // The +10 rate is ten milliseconds per beat. A 21 ms stall makes two beats due together.
  const lastDequeued=49, next=50, step=10, elapsed=21
  for(const lead of [0,25,150]){
    const due=(next-lastDequeued)*step-lead
    const horizon=next+Math.floor((elapsed-due)/step)
    assert(horizon>=51)
    assert.equal(Math.min(horizon,ceiling(lastDequeued)),50)
  }
})
