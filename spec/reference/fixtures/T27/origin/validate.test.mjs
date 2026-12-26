import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {validate} from './validate.mjs'

const source = name => readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')

function edit(file,alter,updatePin=true) {
  const [header,...lines] = source(file).trimEnd().split('\n')
  const rows = lines.map(s=>s.split('\t'))
  const col = key => {
    const index=header.split('\t').indexOf(key)
    assert(index>=0)
    return index
  }
  alter(rows,col)
  const replacement = [header,...rows.map(row=>row.join('\t'))].join('\n')+'\n'
  const pins = JSON.parse(source('pins.json'))
  if (updatePin) pins[file] = createHash('sha256').update(replacement).digest('hex')
  return () => validate(name=>name===file?replacement:name==='pins.json'?JSON.stringify(pins):source(name))
}

test('the whole record verifies with either line ending',()=>{
  const expected = {trials:33,consumers:15,runs:81,comparisons:504,totals:96}
  assert.deepEqual(validate(),expected)
  assert.deepEqual(validate(name=>source(name).replaceAll('\n','\r\n')),expected)
})
test('stale table digest',()=>{
  assert.throws(edit('runs.tsv',rows=>rows.reverse(),false),/runs.tsv changed/)
})
test('different model in the walk arm',()=>{
  assert.throws(edit('models.tsv',(rows,c)=>{ rows[2][c('model_sha256')]='0'.repeat(64) }),/paired model identity/)
})
test('incomplete consumer set',()=>{
  assert.throws(edit('runs.tsv',rows=>rows.splice(2,1)),/missing record t09 F5W/)
})
test('stale walk observation',()=>{
  assert.throws(edit('runs.tsv',(rows,c)=>{ rows[2][c('walk_reads')]='0' }),/walk read counts/)
})
test('withheld trial in the shared split',()=>{
  assert.throws(edit('withheld.tsv',(rows,c)=>{ rows[0][c('split')]='shared' }),/split mismatch/)
})
test('duplicated comparison',()=>{
  assert.throws(edit('comparisons.tsv',rows=>{ rows[1]=rows[0] }),/duplicate record/)
})
test('new failure hidden by unchanged totals',()=>{
  assert.throws(edit('comparisons.tsv',(rows,c)=>{ rows[0][c('added')]='1' }),/failure accounting/)
})
test('direct changes still matter when both values fail',()=>{
  assert.throws(edit('comparisons.tsv',(rows,c)=>{ rows[0][c('changed_bad')]='0' }),/direct changes/)
})
test('off-schedule check',()=>{
  assert.throws(edit('comparisons.tsv',(rows,c)=>{ rows[1][c('first_change')]='99' }),/off-schedule check/)
})
test('summary inconsistent with trial records',()=>{
  assert.throws(edit('summary.tsv',(rows,c)=>{ rows[0][c('samples')]='1' }),/totals disagree/)
})
