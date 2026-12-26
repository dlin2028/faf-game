import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {records} from '../../reference/audit.mjs'

const source = f => readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const table = f => records(source(f+'.tsv'),f)
const hash = text => createHash('sha256').update(text).digest('hex')
const results = table('all')
const pins = table('fingerprints')
const expected = new Map()
for (const f of table('../fields')) {
  for (const key of ['scenario','save','script','terrain']) {
    const file=f.id+(key==='terrain'?'.scmap':'_'+key+'.lua')
    expected.set(f.id+'/'+file,{sha:f[key+'_sha256'],kind:key==='terrain'?'terrain':'lua'})
  }
}
for (const f of table('../desktop/materials')) {
  expected.set(f.id+'/'+f.name,{sha:f.sha256,kind:'dds',size:f.bytes})
}

function compare(rows) {
  assert.equal(rows.length,1037)
  const missing=new Map(expected)
  const bytes={terrain:0,lua:0,dds:0}
  for (const r of rows) {
    const id=r.field+'/'+r.file
    const pin=missing.get(id)
    assert.ok(pin,id)
    assert.equal(r.status,'ok')
    assert.equal(r.actual_sha256,pin.sha,id)
    assert.match(r.bytes,/^[1-9]\d*$/)
    if (pin.size) assert.equal(r.bytes,pin.size)
    bytes[pin.kind]+=Number(r.bytes)
    missing.delete(id)
  }
  assert.equal(missing.size,0)
  assert.deepEqual(bytes,{terrain:1296072324,lua:6009771,dds:397903560})
}

test('independent implementation accounted for all map products',()=>compare(results))
test('identities of the 12 text inputs and the independent digest list',()=>{
  const rows=pins.filter(f=>f.role==='spec'||f.role==='result')
  assert.equal(rows.length,13)
  assert.equal(new Set(rows.map(r=>r.path)).size,13)
  assert.equal(hash(source('all.tsv')),'84ba485b21d4d0137c1b53fbd61565432ec8eb05f5b5a10fca33a6df3d60f110')
  for (const row of rows) {
    assert.match(row.path,/^[A-Za-z0-9_/.-]+\.(json|md|tsv)$/)
    assert.ok(!row.path.includes('..'))
    const s=source((row.role==='spec'?'../../':'')+row.path)
    assert.equal(hash(s),row.sha256,row.path)
    assert.equal(Buffer.byteLength(s),Number(row.bytes))
  }
})
test('a valid file from the wrong field cannot replace a missing or changed one',()=>{
  for (const alteration of [
    {status:'unverified'},{field:'unknown'}, {file:results[1].file},{actual_sha256:results[1].actual_sha256},
    {bytes:'0'},{bytes:'1'}
  ]) assert.throws(()=>compare([{...results[0],...alteration},...results.slice(1)]),assert.AssertionError)
  assert.throws(()=>compare(results.slice(1)),assert.AssertionError)
})
