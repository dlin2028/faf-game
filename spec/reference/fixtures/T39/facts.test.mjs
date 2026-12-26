import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {validate} from './validate.mjs'

const read=key=>readFileSync(new URL(key,import.meta.url),'utf8').replaceAll('\r\n','\n')

function altered(name,edit,repin=true){
  const file=name+'.tsv'
  const [header,...lines]=read(file).trimEnd().split('\n')
  const fields=header.split('\t')
  const rows=lines.map(line=>{
    const values=line.split('\t')
    return Object.fromEntries(fields.map((k,i)=>[k,values[i]]))
  })
  edit(rows)
  const data=[header,...rows.map(row=>fields.map(k=>row[k]).join('\t'))].join('\n')+'\n'
  const pins=JSON.parse(read('pins.json'))
  if(repin)pins[file]=createHash('sha256').update(data).digest('hex')
  return ()=>validate(key=>key===file?data:key==='pins.json'?JSON.stringify(pins):read(key))
}
const entry=(id,arm)=>row=>row.case===id&&row.arm===arm

test('all scenarios retain three matched passes and ordered comparisons',()=>{
  const data=validate()
  assert.equal(data.passes.length,22)
  assert.equal(data.orders.filter(r=>r.helper_fail!=='0').length,9)
  assert.equal(data.deltas.filter(r=>r.baseline==='G1'&&r.direct==='0').length,36)
})
test('edits without a pin update and substitution of the static walk fail',()=>{
  assert.throws(altered('orders',r=>r.pop(),false),/digest/)
  assert.throws(altered('sources',r=>{r.at(-1).sha256=r[0].sha256}),/G4 identity/)
})
test('a skipped calibration or changed order invalidates the delay',()=>{
  assert.throws(altered('inputs',r=>{r[0].arrival='165'}),/arrival/)
  assert.throws(altered('inputs',r=>{r.at(-1).build='195'}),/schedule/)
  assert.throws(altered('orders',r=>{r.find(entry('short','G1')).last_move='168'}),/active command/)
  assert.throws(altered('orders',r=>{r.at(-1).accepted='0'}),/active command/)
})
test('a mismatched field or different prefix is rejected',()=>{
  assert.throws(altered('inputs',r=>{r.at(-1).map=r.at(-1).save}),/same field/)
  assert.throws(altered('passes',r=>{r.at(-1).prefix=r[0].clean}),/same prefix/)
})
test('observed agreement and actual file consumption are required',()=>{
  assert.throws(altered('passes',r=>{r[0].army=r[1].clean}),/army parity/)
  assert.throws(altered('passes',r=>{r.at(-1).ids=r[0].ids}),/ID parity/)
  assert.throws(altered('passes',r=>{r.at(-1).read='GR'}),/reader identity/)
})
test('birth timing, prebirth coverage and initial observations are independently checked',()=>{
  assert.throws(altered('orders',r=>{r.at(-1).factory='198'}),/birth/)
  assert.throws(altered('orders',r=>{r.at(-1).prior_beams='9'}),/beam before birth/)
  assert.throws(altered('orders',r=>{r.find(entry('short','G0')).first_fail='0'}),/helper observations/)
})
test('persistent changes remain distinguishable from repaired failures',()=>{
  assert.throws(altered('deltas',r=>{r[0].fixed='1'}),/prior failures/)
  assert.throws(altered('deltas',r=>{r.find(x=>x.stream==='samples').missing='1'}),/missing rows/)
  assert.throws(altered('entries',r=>r.pop()),/entry count/)
  assert.throws(altered('entries',r=>{r[0].entity='00000004'}))
})
test('retain every scheduled check and every warning',()=>{
  assert.throws(altered('checks',r=>r.pop()),/missing/)
  assert.throws(altered('checks',r=>{r[0].direct='1'}),/check changes/)
  assert.throws(altered('warnings',r=>{r.at(-1).added='1'}),/warning agreement/)
})
test('reject an inserted duplicate or unrequested path',()=>{
  assert.throws(altered('orders',r=>r.push(r[0])),/duplicate key/)
  assert.throws(altered('passes',r=>{r[0].arm='../extra'}),/screen/)
})
