import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { table } from '../tools/differential/tables.mjs'
import { boardingCounters, verifyCommands, verifyRecheck, writerReceipt } from '../tools/neroxis-recheck.mjs'

const source = path=>new URL('../spec/reference/fixtures/T602/'+path,import.meta.url)
const cases = table(source('trials.tsv')).map(row=>JSON.parse(readFileSync(source(row.case+'.json'))))
const keys = {
  'state.txt':'stateSHA256','checks.txt':'checkSHA256','lanes.csv':'lanesSHA256',
  'sync.bin':'syncSHA256','blueprint.txt':'registrySHA256'
}

test('T615 binds both original writers independently, including the advances after game end',()=>{
  const seen = new Set()
  for(const data of cases)for(const side of ['reference','player']){
    const w = data[side], match = writerReceipt(w.replay)
    seen.add(w.replay.sha256)
    assert.equal(match.source,side)
    assert.equal(match.name,data.case)
    assert.deepEqual(match.expected,data.readers[side==='reference'?'refSelf':'playerOnRef'])
    const input = {
      file:w.replay,version:3840,seed:w.seed,terrain:'/maps/'+data.field+'/'+data.field+'.scmap',
      playerArmies:w.players.map(p=>p.army),header:{sha256:w.rawHeaderSHA256},
      commands:{sha256:w.rawCommandRegionSHA256},orders:0,advances:w.advances,closure:'Advance'
    }
    verifyCommands(match,input)
    for(const change of [{file:{...input.file,bytes:0}},{version:3841},{seed:w.seed+1},{terrain:'/different'},
      {playerArmies:input.playerArmies.toReversed()},{header:{sha256:'x'}},{commands:{sha256:'x'}},
      {orders:1},{closure:'EOF'},{advances:w.advances-1}])assert.throws(()=>verifyCommands(match,{...input,...change}))
    if(data.case==='thirteen'&&side==='reference'){
      assert.equal(input.advances-w.end,10)
      assert.throws(()=>verifyCommands(match,{...input,advances:w.end+1}))
    }
    assert.throws(()=>writerReceipt({...w.replay,bytes:w.replay.bytes-1}))
    assert.throws(()=>writerReceipt({...w.replay,sha256:'x'}))
  }
  assert.equal(seen.size,16)
})

test('T615 refuses missing states, lane drift, changed checks, dropped results and added script faults',()=>{
  const match=writerReceipt(cases.find(t=>t.case==='fourteen').reference.replay)
  const {writer,expected}=match
  const files=Object.fromEntries(Object.entries(keys).map(([path,key])=>[path,{sha256:expected[key]}]))
  const reports=Array.from({length:writer.stored},(_,i)=>({beat:i*50,digest:String(i).padStart(32,'0'),source:writer.source}))
  const checks=reports.map(t=>t.beat+' '+t.digest).join('\n')
  const base=[files,reports,checks,expected.sync,expected.scriptFaults]
  verifyRecheck(match,...base)
  const reject=(index,value)=>assert.throws(()=>verifyRecheck(match,...base.with(index,value)))
  for(const key of Object.keys(files)){
    reject(0,{...files,[key]:undefined})
    reject(0,{...files,[key]:{sha256:'changed'}})
  }
  reject(1,reports.slice(1))
  for(const change of [{beat:2},{source:1},{digest:'changed'}])reject(1,reports.with(0,{...reports[0],...change}))
  reject(2,checks.slice(0,-1))
  const sync=expected.sync
  for(const change of [{lastBeat:writer.end-1},{events:sync.events.toReversed()},{players:sync.players.slice(1)},
    {readerBeats:writer.end+2},{totalDesyncs:1}])reject(3,{...sync,...change})
  reject(4,expected.scriptFaults+1)
})

test('T615 looks up both decal counters by beat and column',()=>{
  const rows=Array.from({length:12291},(_,i)=>[i,i===12290?561:0,i===12250?576:0].join(','))
  const text=list=>'beat,decals_remove,decals_add\r\n'+list.join('\r\n')+'\r\n'
  assert.deepEqual(boardingCounters(text(rows)),[576,561])
  for(const [i,value] of [[12250,'12250,0,577'],[12290,'12290,562,0'],[12250,'12249,0,576']])
    assert.throws(()=>boardingCounters(text(rows.with(i,value))))
  assert.throws(()=>boardingCounters(text(rows).replace('decals_add','other')))
  assert.throws(()=>boardingCounters(text(rows.slice(0,-1))))
})
