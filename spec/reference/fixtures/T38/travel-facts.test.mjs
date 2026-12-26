import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {validate} from './travel-validate.mjs'

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
function edit(name,modify,repin=true){
  const file='travel-'+name+'.tsv'
  const [names,...lines]=read(file).trimEnd().split('\n')
  const keys=names.split('\t')
  const rows=lines.map(s=>{
    const values=s.split('\t')
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
  modify(rows)
  const raw=[names,...rows.map(r=>keys.map(k=>r[k]).join('\t'))].join('\n')+'\n'
  const pins=JSON.parse(read('travel-pins.json'))
  if(repin)pins[file]=createHash('sha256').update(raw).digest('hex')
  return ()=>validate(k=>k===file?raw:k==='travel-pins.json'?JSON.stringify(pins):read(k))
}

test('all comparison pairs verify on both line endings',()=>{
  const expected={cases:2,newReaders:18,validatedReaders:36,pairs:10,deltas:180,entries:60,scheduled:240,rejected:['G1','G2','G3']}
  assert.deepEqual(validate(),expected)
  assert.deepEqual(validate(k=>read(k).replaceAll('\n','\r\n')),expected)
})
test('stale table pin and altered tool receipts',()=>{
  assert.throws(edit('deltas',r=>r.reverse(),false),/travel-deltas.tsv changed/)
  assert.throws(edit('receipts',r=>{r[4].sha256='0'.repeat(64)}),/input identities/)
})
test('generated clips must be consumed',()=>{
  assert.throws(edit('passes',r=>{r.find(v=>v.arm==='G1').read='GR'}),/read origin/)
})
test('preserve the recording and registry',()=>{
  assert.throws(edit('passes',r=>{r[2].recording=r.at(-1).recording}),/recording identity/)
  assert.throws(edit('passes',r=>{r[1].registry='5333'}),/registry/)
})
test('missing pass or duplicate delta',()=>{
  assert.throws(edit('passes',r=>r.pop()),/missing/)
  assert.throws(edit('deltas',r=>r.push(r[0])),/duplicate/)
})
test('all three reader streams agree',()=>{
  for(const k of ['army','ids','clean','checks','state','views','entries']){
    assert.throws(edit('passes',r=>{r[4][k]='1'.repeat(64)}),/reader agreement/)
  }
})
test('distinguish changed values and newly failing observations',()=>{
  assert.throws(edit('deltas',r=>{r[0].gained='0'}),/new count/)
  assert.throws(edit('deltas',r=>{r[0].changed='0'}),/changed values/)
})
test('preserve activity and first observations',()=>{
  assert.throws(edit('passes',r=>{r[2].activity='0'.repeat(64)}),/public activity/)
  assert.throws(edit('deltas',r=>{r.find(x=>x.stream==='samples').missing='1'}),/missing or extra/)
})
test('keep every scheduled check, including matching checks',()=>{
  assert.throws(edit('scheduled',r=>r.pop()),/missing/)
  assert.throws(edit('scheduled',r=>{r[1].beat='49'}),/missing/)
  assert.throws(edit('scheduled',r=>{r[0].direct='1'}),/exact checks/)
})
test('native mismatches must agree with status and warning counts',()=>{
  assert.throws(edit('warnings',r=>{r[0].status='1'}),/native status/)
  assert.throws(edit('warnings',r=>{r[0].current='8'}),/warnings/)
})
test('unexpected lane and missing ordered entries',()=>{
  assert.throws(edit('entries',r=>{r[0].lane='u'}),/ordered update lane/)
  assert.throws(edit('entries',r=>r.pop()),/ordered entry total/)
})
test('pair totals must equal their per-recording components',()=>{
  assert.throws(edit('totals',r=>{r[0].rows='1'}),/aggregate rows/)
})
