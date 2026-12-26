import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {validate} from './validate.mjs'

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
const expected={scenes:8,passes:16,states:1788,checks:38,mismatches:675,observations:160,changed:20}
function edit(file,modify,repin=true) {
  const [header,...lines]=read(file).trimEnd().split('\n')
  const keys=header.split('\t')
  const table=lines.map(s=>{
    const cells=s.split('\t')
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i]]))
  })
  modify(table)
  const raw=[header,...table.map(r=>keys.map(k=>r[k]).join('\t'))].join('\n')+'\n'
  const pins=JSON.parse(read('pins.json'))
  if (repin)pins[file]=createHash('sha256').update(raw).digest('hex')
  return ()=>validate(name=>name===file?raw:name==='pins.json'?JSON.stringify(pins):read(name))
}
test('verify all measurements across line endings',()=>{
  assert.deepEqual(validate(),expected)
  assert.deepEqual(validate(file=>read(file).replaceAll('\n','\r\n')),expected)
})
test('detect a stale receipt',()=>{
  assert.throws(edit('passes.tsv',r=>r.reverse(),false),/passes.tsv changed/)
})
test('reject a different packet observer',()=>{
  assert.throws(edit('metadata.tsv',r=>{r[0].sha256='a'.repeat(64)}),/tool identities/)
})
test('check reader focus, packet seat and model source',()=>{
  for (const [key,wrong,message] of [['focus','0',/focus/],['army','1',/owner/],['read','R-',/source/],['registry','5333',/registry/]]) {
    assert.throws(edit('passes.tsv',r=>{r[1][key]=wrong}),message)
  }
})
test('require the same scenario and recording',()=>{
  for (const key of ['scenario','replay','script']) {
    assert.throws(edit('passes.tsv',r=>{r[1][key]='0'.repeat(64)}),/input identity/)
  }
})
test('require the full ordered interval for every pass',()=>{
  for(const key of ['views','entries','state','checks','clean','ordinary','packet']) {
    assert.throws(edit('passes.tsv',r=>{r[0][key]='0'.repeat(64)}),/pass agreement/)
  }
})
test('reject a fabricated owner',()=>{
  assert.throws(edit('snapshots.tsv',r=>{r[1].entity='5ff00000'}),/unexpected entity/)
})
test('identify a shifted script tick',()=>{
  assert.throws(edit('snapshots.tsv',r=>{r[2].building='0'}),/script tick/)
})
test('do not fill an absent packet',()=>{
  assert.throws(edit('snapshots.tsv',r=>{r[1].present='0'}),/filled absent transform/)
})
test('require all and only preselected beats',()=>{
  assert.throws(edit('snapshots.tsv',r=>{r[0].beat='52'}),/missing/)
  assert.throws(edit('snapshots.tsv',r=>{r[1]=r[0]}),/duplicate/)
  assert.throws(edit('snapshots.tsv',r=>{r.pop()}),/missing/)
})
test('preserve the quaternion order and signed zero',()=>{
  assert.throws(edit('snapshots.tsv',r=>{r[0].qx='-0'}),/binary32 qx/)
  assert.throws(edit('snapshots.tsv',r=>{r[1].qw_bits=r[1].qz_bits}),/binary32 qw/)
})
test('detect changes disguised by editing both component columns',()=>{
  assert.throws(edit('snapshots.tsv',r=>{r[1].x='0';r[1].x_bits='00000000'}),/component x/)
})
test('verify update identities independent of transform fields',()=>{
  assert.throws(edit('snapshots.tsv',r=>{r[1].update='0'.repeat(16)}),/update identity/)
  assert.throws(edit('changes.tsv',r=>{r[1].digest_only='1'}),/digest-only count/)
})
test('preserve per-snapshot position and rotation counts',()=>{
  assert.throws(edit('changes.tsv',r=>{r[1].position='1'}),/position count/)
  assert.throws(edit('changes.tsv',r=>{r[1].orientation='1'}),/orientation count/)
})
test('check onset and the full count of changed beats',()=>{
  assert.throws(edit('intervals.tsv',r=>{r.find(x=>x.count!=='0').first='55'}),/first change/)
  assert.throws(edit('intervals.tsv',r=>{r.find(x=>x.count!=='0').count='1'}),/interval continuity/)
})
