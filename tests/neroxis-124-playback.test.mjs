import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { syrtis124Pins } from '../tools/neroxis-field.mjs'

const file=name=>new URL('../spec/reference/fixtures/'+name,import.meta.url)
const data=name=>JSON.parse(readFileSync(file(name+'.json')))
const records=name=>table(file('T635/'+name+'.tsv'))
const sha=s=>hash('sha256',s)
const sum=(rows,key)=>rows.reduce((s,r)=>s+Number(r[key]),0)

test('T635 preserves both writers from the local host and guest matches on the new readers',()=>{
  const runs=records('peers')
  const expected=new Map()
  for(const [fixture,input]of [['T530','roles'],['T533','peers']]){
    for(const {readers,receipt,...trial}of data('T615/'+input)){
      const id=[fixture,trial.trial??'m02',trial.tag].join('/')
      assert(!expected.has(id))
      expected.set(id,{trial,receipt})
    }
  }
  assert.deepEqual([expected.size,runs.length,sum(runs,'states')*2,sum(runs,'checks')*2],[6,6,3232,72])
  for(const r of runs){
    const id=[r.fixture,r.trial,r.writer].join('/')
    const {trial:t,receipt}=expected.get(id)
    assert(expected.delete(id))
    const earlier=data(r.fixture+'/'+r.trial)
    const writer=earlier.pairs.find(p=>p.role===r.writer)
    assert.equal(r.recording,writer.recorder.sha256)
    assert.equal(r.commands,earlier.commandsSha256)
    assert.deepEqual([r.player,r.independent],[syrtis124Pins.player,syrtis124Pins.independent])
    assert.deepEqual([r.recording,r.commands,+r.advances,+r.states,+r.checks,+r.extra,r.fixes,r.reportRows],
      [t.recording.file.sha256,t.recording.commands.sha256,t.recording.advances,t.states,t.checks,t.tail,t.fixes,t.reportRows])
    assert.equal(r.identity,sha(JSON.stringify(t)))
    assert.match(r.receipt,/^[a-f0-9]{64}$/)
    assert.notEqual(r.receipt,receipt)
  }
  assert.equal(expected.size,0)
})


test('T635 compares two writers on each of two readers across every occupied seat count',()=>{
  const fresh=records('trial-readers')
  const prior=table(file('T619/trials.tsv'))
  const extended=data('T615/readers')
  const timed=records('outcomes')
  const result=new Map()
  assert.deepEqual([fresh.length,timed.length],[60,135])
  const digests=['states_sha256','checks_sha256','registry_sha256','lanes_sha256','sync_sha256']
  const files=['state.txt','checks.txt','blueprint.txt','lanes.csv','sync.bin']
  const found=new Set()
  const matched=new Map()
  for(const r of fresh){
    const key=[r.name,r.source,r.kit].join('/')
    assert(!found.has(key))
    found.add(key)
    assert.equal(r.manifest,syrtis124Pins[r.kit])
    assert.equal(+r.end+3,+r.states)
    assert.equal(+r.outcomes,+r.occupied)
    assert.equal(+r.desyncs,0)
    assert.equal(+r.checks-Number(r.reports),['rematch','eight'].includes(r.name)?1:0)
    const expected=digests.map(k=>r[k])
    const set=matched.get(r.name)??new Set()
    const slot=r.source+'/'+r.kit
    assert(!set.has(slot))
    set.add(slot)
    matched.set(r.name,set)
    const columns=[r.recording,r.readerExe,r.init,+r.advances,+r.states,+r.checks,+r.reports,+r.scriptFaults]
    let players
    if(r.series==='T602'){
      const old=extended.find(t=>t.name===r.name&&t.source===r.source&&t.kit===r.kit)
      assert(old)
      assert.deepEqual(columns,[old.replay,old.exe,old.init,old.advances,old.results.readerBeats,
        Math.ceil(old.results.readerBeats/50),old.checks,old.faults])
      assert.deepEqual(expected,files.map(k=>old.files[k].sha256))
      players=old.results.players
    }else{
      const old=prior.find(t=>t.case===r.name&&t.writer===r.source&&t.reader===r.kit)
      assert.equal(r.series,old.fixture)
      assert.deepEqual(columns,[old.recording,old.reader_exe,old.init,+old.advances,+old.states,+old.checks,
        +old.reports,+old.script_faults])
      assert.deepEqual(expected,digests.map(k=>old[k]))
      players=data(r.series+'/'+r.name).readers.refSelf.sync.players
    }
    for(const name of ['receipt','log','launch','access'])assert.match(r[name],/^[a-f0-9]{64}$/)
    const events=timed.filter(t=>t.name===r.name).map(t=>({army:+t.army,beat:+t.beat,result:t.result}))
    assert.equal(events.length,+r.occupied)
    assert.deepEqual(events,players)
    if(result.has(r.name))assert.deepEqual(result.get(r.name),events)
    result.set(r.name,events)
  }
  assert.equal(matched.size,15)
  for(const roles of matched.values()){
    assert.deepEqual(roles,new Set(['player/player','reference/player','reference/independent','player/independent']))
  }
  assert.deepEqual([...result.values()].map(r=>r.length).sort((a,b)=>a-b),
    Array.from({length:15},(_,i)=>i+2))
  assert.deepEqual(['states','checks','reports','outcomes','scriptFaults'].map(k=>sum(fresh,k)),
    [880536,17636,17628,540,2216])
})

test('T635 counts actual reads separately from the files available in the two installations',()=>{
  const paths=records('paths'),access=records('reads'),replays=records('trial-readers')
  const all=new Set([121,122,123,124].flatMap(v=>table(
    new URL('../spec/reproduction/sim-'+v+'-changes.tsv',import.meta.url)).map(r=>r.path)))
  assert.equal(paths.length,29)
  assert.equal(access.length,60)
  assert.deepEqual(paths.map(t=>t.key),paths.map((t,i)=>'p'+(i+1)))
  assert.deepEqual(new Set(paths.map(t=>t.file)),all)
  for(const {key,tests,reads}of paths){
    assert.equal(+tests,access.filter(t=>+t[key]>0).length)
    assert.equal(+reads,sum(access,key))
  }
  for(const [i,r]of access.entries()){
    const {name,source,kit}=replays[i]
    assert.deepEqual([r.name,r.source,r.kit],[name,source,kit])
    const peer=access.find(t=>t.name===name&&t.source===source&&t.kit!==kit)
    assert.deepEqual({...r,kit:peer.kit},peer)
    for(const {key}of paths)assert.match(r[key],/^\d+$/)
  }
})

test('T635 excludes the interrupted Independent nine-player output and verifies the complete rerun',()=>{
  const rows=records('interrupted')
  assert.deepEqual(rows.map(r=>r.file),['state.txt','checks.txt','lanes.csv','blueprint.txt','sync.bin'])
  const completed=records('trial-readers').find(r=>r.name==='nine'&&r.source==='reference'&&r.kit==='independent')
  const previous=data('T615/readers').find(r=>r.name==='nine'&&r.source==='reference'&&r.kit==='independent')
  assert.deepEqual([+completed.states,+completed.checks,+completed.desyncs],[17706,355,0])
  const keys=['states_sha256','checks_sha256','lanes_sha256','registry_sha256','sync_sha256']
  for(const [i,r] of rows.entries()){
    assert.deepEqual([r.case,r.writer,r.reader],['nine','reference','independent'])
    assert.equal(r.baselineSHA256,previous.files[r.file].sha256)
    assert.equal(r.baselineSHA256,completed[keys[i]])
    assert.equal(r.baselineSHA256===r.observedSHA256,r.file!=='sync.bin')
    if(r.file!=='sync.bin')assert.equal(+r.observedBytes,+r.prefix)
  }
  const sync=rows.at(-1)
  assert.deepEqual([+sync.baselineBytes,+sync.observedBytes,+sync.prefix,+sync.suffix],
    [14407943,14374248,11074249,3298682])
  assert.equal(+sync.baselineBytes - +sync.observedBytes,33695)
})
