import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {classify,plan} from './phase.mjs'
import observed from './observation.json' with {type:'json'}

const headers={
  'readers.tsv':'case role exit states checks packets entries samples preference version ready',
  'comparisons.tsv':'case left right state view updates token checks packets entries first_extra left_packets left_entries right_packets right_entries'
}
function table(file) {
  const lines=readFileSync(new URL(file,import.meta.url),'utf8').trimEnd().split(/\r?\n/)
  const columns=lines.shift().split('\t')
  assert.deepEqual(columns,headers[file].split(' '))
  return lines.map(line=>{
    const cells=line.split('\t')
    assert.equal(cells.length,columns.length)
    return Object.fromEntries(columns.map((field,i)=>[field,cells[i]]))
  })
}
const readers=table('readers.tsv'), comparisons=table('comparisons.tsv')
const roles=['reference','reference-observed','empty','empty-observed','child','child-observed']
const child=name=>name.startsWith('child')
const expected=[
  {id:'q183',advances:374,positions:[0,51,101,154,205,255,305,355],extra:[0,0,0,1,1,1],deviations:9},
  {id:'q182',advances:372,positions:[0,52,102,154,204,254,303,354],extra:[0,1,1,1,0,1],deviations:8}
]
function validate({trials,alignment,readerTotals},r,p) {
  assert.equal(trials.length,2)
  const scores=trials.map(t=>t.observation)
  const first=classify(scores.slice(0,1))
  assert.equal(first.next,'q182')
  assert.deepEqual(first.predicted,{erasure:[],activeAt300:[300]})
  assert.deepEqual(classify(scores),{
    remaining:['erasure'],rejectedAt:{erasureAt250Only:'q183',activeAt300:'q182'},
    stop:true,next:null,predicted:null
  })
  const ranges=plan.relativeComparison
  assert.deepEqual(ranges,{beforeEither:[10,181],requestOffsets:[0,177],extra:{q183:[182],q182:[360]}})
  const length=([a,b])=>b-a+1
  assert.deepEqual(alignment,{early:length(ranges.beforeEither),relative:length(ranges.requestOffsets),
    unchanged:{q183:ranges.extra.q183[0],q182:ranges.extra.q182[0]},keys:14})
  assert.equal(new Set(trials.map(t=>t.native)).size,2)
  assert.equal(r.length,14)
  assert.equal(p.length,30)
  const sums={states:0,checks:0,packets:0,entries:0,samples:0,pairs:0,unilateral:0,unilateralEntries:0}
  for(const [i,t] of trials.entries()){
    const {id,advances,positions,extra,deviations}=expected[i]
    assert.equal(t.observation.id,id)
    assert.match(t.native,/^[a-f0-9]{64}$/)
    assert.equal(t.advances,advances)
    assert.deepEqual(t.positions,positions)
    for(const [j,pos] of positions.entries()) {
      const beat=plan.liveChecks[j]
      assert(pos>=beat && pos-beat<=127 && pos<advances)
    }
    const rows=r.filter(x=>x.case===id)
    assert.deepEqual(rows.map(x=>x.role),['live',...roles])
    assert.deepEqual(Object.values(rows[0]),[id,'live','0','361','8','-','-','-','59','65','70'])
    const rr=rows.slice(1)
    for(const [j,b] of rr.entries()){
      const packets=advances+5+extra[j]
      const offset=j<2?0:1
      assert.deepEqual(Object.values(b),[id,roles[j],i===0&&child(roles[j])?1:0,
        advances+3,8,packets,2*packets+735,j%2?351:0,54+offset,60+offset,63+offset].map(String))
      for(const f of ['states','checks','packets','entries','samples'])sums[f]+=Number(b[f])
    }
    const pairs=p.filter(x=>x.case===id)
    assert.equal(pairs.length,15)
    let cursor=0,excess=0
    for(const [j,b] of rr.entries()){
      for(const a of rr.slice(0,j)){
        const split=child(a.role)!==child(b.role)
        const common=Math.min(+a.packets,+b.packets), entries=Math.min(+a.entries,+b.entries)
        const left=+a.packets-common,right=+b.packets-common
        const when=split?113:'-'
        assert.deepEqual(Object.values(pairs[cursor++]),[
          id,a.role,b.role,when,when,split?14:0,split?9:'-',split&&!i?300:'-',
          common,entries,left+right?common:'-',left,2*left,right,2*right
        ].map(String))
        sums.pairs++
        excess+=left+right
        sums.unilateralEntries+=2*(left+right)
      }
    }
    assert.equal(excess,deviations)
    sums.unilateral+=excess
  }
  assert.deepEqual(sums,readerTotals)
}
test('two recordings, twelve readers and thirty ordered comparisons',()=>{
  validate(observed,readers,comparisons)
})
test('the release and the accounting fail independently',()=>{
  for(const mutate of [
    x=>x.trials[0].positions[6]=300,
    x=>x.trials[0].observation.unequal=[],
    x=>x.trials[1].observation.observedUnequal=[300],
    x=>x.trials[1].observation.mass[10]--,
    x=>x.alignment.relative--,
    (_,r)=>r[4].preference='100',
    (_,r)=>r[5].exit='0',
    (_,r)=>r[13].samples='350',
    (_,r,p)=>p[0].right='empty',
    (_,r,p)=>p[6].token='8',
    (_,r,p)=>p[6].checks='-',
    (_,r,p)=>p[3].right_entries='0',
    (_,r,p)=>p.at(-1).state='113'
  ]){
    const args=structuredClone([observed,readers,comparisons])
    mutate(...args)
    assert.throws(()=>validate(...args),assert.AssertionError)
  }
})
