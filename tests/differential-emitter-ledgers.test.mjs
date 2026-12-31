import assert from 'node:assert/strict'
import test from 'node:test'
import { table } from '../tools/differential/cases.mjs'

const pin='d007f0a2c44b9657dc796e1ce14bbce78175be034879c8ffc2d42ab337dc3c4b'
const read=name=>table(new URL('../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const sum=(rows,key)=>rows.reduce((total,row)=>total+Number(row[key]),0)
const select=(rows,{id,profile})=>rows.filter(r=>r.id===id&&r.profile===profile)
const fields=(rows,keys)=>keys.split(' ').map(k=>sum(rows,k))

const plans=[
  ['T573',['T570'],['base','owners','motion','props'],[0,2,4,4],[1456,516,75,0],[8024,164,164,8024,50456,15595]],
  ['T577',['T572','T575','T576'],['base','engine','exhaust'],[0,1,1],[8,3,0],[5406,114,114,5406,63964,42356]],
]

for(const [group,sources,profiles,sizes,changed,totals] of plans){
  const get=key=>read(group+'/'+key)
  const trials=get('trials'), stages=get('stages'), uses=get('uses'), first=get('first')
  const files=get('files'), loads=get('loads')
  const base=sources.flatMap(set=>read(set+'/receipts').map(r=>({...r,set})))

  test(group+' compares each native recording on the same live interval and records the tail separately',()=>{
    assert.deepEqual([...new Set(trials.map(r=>r.profile))],profiles)
    for(const profile of profiles){
      const rows=trials.filter(r=>r.profile===profile)
      assert.deepEqual(rows.map(r=>r.id).sort(),base.map(r=>r.id).sort())
      assert.deepEqual(fields(rows,'states checks stored views entries events'),totals)
      for(const r of rows){
        const b=base.find(v=>v.id===r.id&&v.set===r.set)
        const n=read(r.set+'/native').find(v=>v.id===r.id)
        const c=read(r.set+'/through-cap').find(v=>v.id===r.id.slice(0,-2))
        assert.deepEqual([r.pin,r.script,r.manifest,r.replay,r.events],[pin,b.scriptSHA256,b.manifestSHA256,b.replaySHA256,b.events])
        assert.deepEqual([r.cap,r.states,r.checks,r.views,r.entries],[c.cap,c.states,c.checks,c.views,c.entries])
        assert.deepEqual([n.nativeSHA256,n.writerStates,n.writerChecks,n.distinct],[r.replay,r.states,r.checks,r.stored])
        assert.deepEqual([n.writerFaults,n.readerFaults,c.startupOnly,n.changedStates,n.changedChecks,n.wrong,n.missing],
          ['1','1','1','0','0','0','-'])
        assert.deepEqual([r.live,r.statesAfter,r.checksAfter,r.strict],['1','0','0','0'])
        assert(+r.viewsAfter>0&&+r.entriesAfter>0)
        assert.equal(r.reference,trials.find(a=>a.id===r.id&&a.profile==='base').reference)
        assert.equal(r.reference===r.observed,+r.changed===0)
        assert.equal(+r.ordered,Number(+r.changed===0))
        if(r.id.endsWith('-a'))assert.equal(+r.changed,0)
      }
    }
  })

  test(group+' validates mounted overrides, observed reads and event differences by consumer',()=>{
    for(const rows of [loads,uses,first,stages])for(const r of rows)assert.equal(select(trials,r).length,1)
    for(const [i,profile] of profiles.entries()){
      const rows=trials.filter(r=>r.profile===profile)
      const layer=files.filter(r=>r.profile===profile)
      assert.equal(sum(rows,'changed'),changed[i])
      assert.equal(layer.length,sizes[i])
      assert.equal(new Set(layer.map(r=>r.path)).size,layer.length)
      for(const file of layer){
        assert.match(file.sha256,/^[a-f0-9]{64}$/)
        assert(+file.bytes>0)
        assert(loads.some(r=>r.profile===profile&&r.path===file.path&&r.source==='diagnostic'))
      }
      for(const r of rows){
        assert.equal(r.layer,layer[0]?.layer??'-')
        assert(layer.every(file=>file.layer===r.layer))
        const paths=select(loads,r)
        assert(paths.length>0)
        assert.deepEqual(paths.map(p=>[p.path,p.reads]),select(loads,{...r,profile:'base'}).map(p=>[p.path,p.reads]))
        for(const path of paths){
          assert(+path.reads>0)
          assert.equal(path.source,layer.some(file=>file.path===path.path)?'diagnostic':'content')
        }
        const points=select(stages,r)
        assert.deepEqual(fields(points,'rows different'),[+r.events,+r.changed])
        assert.equal(sum(select(uses,r),'different'),+r.changed)
        const failures=select(first,r)
        assert.deepEqual(failures.map(a=>a.stage).sort(),points.filter(s=>+s.different).map(s=>s.stage).sort())
        for(const f of failures)assert(+f.tick<=+r.cap&&+f.row<=+r.events)
      }
    }
  })
}

function differences(group,keys) {
  const rows=read(group+'/uses').filter(r=>+r.different)
  return Object.fromEntries([...Map.groupBy(rows,r=>r.profile)].map(([profile,values])=>
    [profile,keys.map(key=>sum(values.filter(r=>r.stage===key),'different'))]))
}

test('T573 separates the opening phase from the wreckage basis and preserves actual launches',()=>{
  const keys=['poll','adjacent','visibility','numeric','source','prop','adjacentProp','emitted']
  const cases=differences('T573',keys)
  assert.deepEqual(cases.base,[1344,8,2,7,20,60,12,3])
  assert.deepEqual(cases.motion,[0,0,0,0,0,60,12,3])
  const first=read('T573/first')
  assert.deepEqual(first.filter(f=>f.stage==='point').map(r=>[r.profile,+r.tick,r.field]),
    [['base',5,'x'],['base',5,'x'],['owners',6,'forwardX'],['owners',6,'forwardX']])
  assert(first.filter(f=>f.profile==='motion').every(r=>r.reason==='prop'&&r.field==='forwardY'))
})

test('T577 isolates the selected exhaust after its moving parent is corrected',()=>{
  assert.deepEqual(differences('T577',['ancestor-1','selected-1','selected-5']),
    {base:[3,2,3],engine:[0,0,3]})
  const first=read('T577/first')
  assert.equal(first.length,4)
  for(const r of first){
    assert.equal(+r.tick,373)
    assert.equal(r.field,'x')
    assert.deepEqual([r.reason,+r.slot],r.profile==='base'?['ancestor',1]:['selected',5])
  }
})
