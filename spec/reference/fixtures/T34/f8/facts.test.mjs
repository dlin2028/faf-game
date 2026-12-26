import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {validate} from './validate.mjs'

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
function edit(name,modify,repin=true){
  const file=name+'.tsv'
  const [names,...lines]=read(file).trimEnd().split('\n')
  const keys=names.split('\t')
  const rows=lines.map(s=>{
    const values=s.split('\t')
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
  modify(rows)
  const raw=[names,...rows.map(r=>keys.map(k=>r[k]).join('\t'))].join('\n')+'\n'
  const pins=JSON.parse(read('pins.json'))
  if(repin)pins[file]=createHash('sha256').update(raw).digest('hex')
  return ()=>validate(k=>k===file?raw:k==='pins.json'?JSON.stringify(pins):read(k))
}
test('all 16 conditions verify on either line ending',()=>{
  const result={conditions:16,readers:55,streams:288,updates:24,comparisons:160,scheduled:202,totals:90}
  assert.deepEqual(validate(),result)
  assert.deepEqual(validate(k=>read(k).replaceAll('\n','\r\n')),result)
})
test('file identities matter',()=>{
  assert.throws(edit('passes',r=>r.reverse(),false),/passes.tsv changed/)
  assert.throws(edit('tools',r=>{r[0].sha256='0'.repeat(64)}),/tool identity/)
})
test('different model or gait read',()=>{
  assert.throws(edit('passes',r=>{r.find(x=>x.arm==='f8walk').read='GR'}),/model or gait/)
})
test('observer agreement',()=>{
  for(const key of ['clean','army','ids','packet','views','state','checks','entries']){
    assert.throws(edit('passes',r=>{r[0][key]='0'.repeat(64)}),/ordered streams/)
  }
})
test('no sparse pass on a held condition',()=>{
  assert.throws(edit('passes',r=>{const x=r.find(x=>x.series==='hold');x.packet=x.clean}),/scope/)
})
test('missing and duplicate evidence',()=>{
  assert.throws(edit('passes',r=>r.pop()),/missing/)
  assert.throws(edit('deltas',r=>r.push(r[0])),/duplicate/)
  assert.throws(edit('components',r=>r.pop()),/missing/)
})
test('newly failed rows cannot disappear from the count',()=>{
  assert.throws(edit('deltas',r=>{r[0].gained='1'}),/new count/)
})
test('failed values can differ even if both still fail',()=>{
  assert.throws(edit('deltas',r=>{r.find(x=>x.changed!=='0').changed='0'}),/changed values/)
})
test('missing samples and imprecise coverage',()=>{
  assert.throws(edit('deltas',r=>{r[0].missing='1'}),/missing or extra/)
  assert.throws(edit('deltas',r=>{r[0].exact='0'}),/exact count/)
})
test('onset must match the check schedule',()=>{
  assert.throws(edit('deltas',r=>{r.find(x=>x.stream==='checks'&&x.next!=='0').first_next='99'}),/check schedule/)
})
test('unexpected entity and missing direct row',()=>{
  assert.throws(edit('entries',r=>{r[0].entity='00000000'}),/unexpected role/)
  assert.throws(edit('entries',r=>r.pop()),/direct update count/)
})
test('checksum warnings and native status',()=>{
  assert.throws(edit('warnings',r=>{r[0].status='1'}),/verdict/)
  assert.throws(edit('warnings',r=>{r[0].current='8'}),/warning accounting/)
})
test('a new warning at the same total',()=>{
  assert.throws(edit('warnings',r=>{r[0].added='1';r[0].removed='1'}),/new non-check warnings/)
})
test('compare public components and entry flags',()=>{
  assert.throws(edit('components',r=>{r[0].x='gained'}),/stationary control/)
  assert.throws(edit('components',r=>{r.find(x=>x.entry_prior==='1').entry_prior='0'}),/component and entry/)
})
test('summary disagreement',()=>{
  assert.throws(edit('totals',r=>{r[0].fixed='0'}),/totals fixed/)
})


test('reject an omitted or moved scheduled check',()=>{
  assert.throws(edit('scheduled',r=>r.pop()),/missing/)
  assert.throws(edit('scheduled',r=>{r[1].beat='49'}),/missing/)
})
test('both sides must report the same F8 check',()=>{
  assert.throws(edit('scheduled',r=>{
    const x=r.find(x=>x.baseline==='f7'&&x.next==='0')
    x.next='1'
    x.direct=x.prior==='0'?'1':'0'
  }),/same F8 check/)
})
test('retain both historical baselines',()=>{
  assert.throws(edit('deltas',r=>{r[0].baseline='f7'}),/duplicate/)
})
test('do not conceal changed persistent scheduled failures',()=>{
  assert.throws(edit('scheduled',r=>{
    const x=r.find(x=>x.prior==='1'&&x.next==='1')
    x.direct=x.direct==='1'?'0':'1'
  }),/scheduled count/)
})
