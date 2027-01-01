import assert from 'node:assert/strict'
import { mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { catalog as desktop } from '../spec/reproduction/desktop.mjs'
import { catalog120, catalog124, check120, check124 } from '../spec/reproduction/syrtis.mjs'
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { sevenFields, syrtis120Pins, syrtis124Pins, syrtisProvider, syrtisRevision } from '../tools/neroxis-field.mjs'
import { install124, neroxis124, plan124, verify124 } from '../tools/neroxis-library.mjs'
import { base124 } from '../tools/neroxis-player.mjs'
import { rosterPlan } from '../tools/neroxis-rosters.mjs'

const spec=file=>new URL('../spec/'+file,import.meta.url)
const serialize=object=>JSON.stringify(object,null,2)+'\n'
const total=files=>files.reduce((n,r)=>n+r.bytes,0)

test('T635 selects distinct installations for the same seven generated fields',()=>{
  const current=syrtisRevision('reproduction-sim-124-syrtis')
  const base=desktop('sim-124'),next=catalog124(),previous=catalog120()
  const edition=JSON.parse(readFileSync(spec('forms/sim-124/edition.json')))
  assert.equal(base124,edition.manifest_sha256)
  assert.equal(neroxis124,syrtis124Pins.player)
  assert.equal(syrtisProvider(base124),undefined)
  assert.equal(syrtisProvider(sha256(serialize(base))),undefined)
  for(const role of ['player','independent']){
    assert.equal(syrtisProvider(syrtis124Pins[role]),current)
    assert.notEqual(syrtisProvider(syrtis120Pins[role]),current)
  }
  assert.equal(sha256(serialize(next)),syrtis124Pins.independent)
  assert.equal(sha256(serialize(previous)),syrtis120Pins.independent)
  const verified=table(spec('reference/fixtures/T635/verification.tsv'))
  assert.deepEqual(verified.map(t=>[t.installation,t.manifestSHA256,+t.files,+t.bytes,+t.scenarios]),[
    ['T615-Player',syrtis120Pins.player,6666,3558484491,68],
    ['T635-Player',syrtis124Pins.player,6666,3558763335,68],
    ['T635-Independent',syrtis124Pins.independent,6652,3558515995,68],
  ])
  assert.equal(current.revision,next.revision)
  assert.deepEqual(next.scenarios,previous.scenarios)
  assert.deepEqual(next.scenarios.slice(61),sevenFields)
  assert.equal(current.fields,sevenFields)
  const generated=next.files.filter(r=>r.source==='reproduction')
  assert.deepEqual([generated.length,total(generated)],[current.generated,current.bytes])
  assert.deepEqual([next.files.length,total(next.files)],[6652,3558515995])
  const prior=new Map(previous.files.map(r=>[r.path,r]))
  assert.deepEqual(next.files.map(r=>r.path),[...prior.keys()])
  const changes=next.files.filter(r=>prior.get(r.path).sha256!==r.sha256)
  const updates=new Map()
  for(const revision of [121,122,123,124]){
    for(const edit of table(spec('reproduction/sim-'+revision+'-changes.tsv'))){
      assert(prior.has(edit.path))
      updates.set(edit.path,edit)
    }
  }
  assert.equal(updates.size,29)
  const expected=next.files.filter(row=>updates.has(row.path)).map(row=>updates.get(row.path))
  assert.deepEqual(changes.map(({path,bytes,sha256})=>({path,bytes:String(bytes),sha256})),expected)
  for(const r of table(spec('reference/fixtures/T599/setups.tsv'))){
    const now=rosterPlan(next,r.case),old=rosterPlan(previous,r.case)
    assert.equal(sha256(JSON.stringify(now.request,null,2)),r.requestSHA256)
    assert.equal(now.match.length,+r.matchBytes)
    assert.deepEqual(now.match,old.match)
  }
  using temp=mkdtempDisposableSync(join(tmpdir(),'neroxis-124-'))
  const path=join(temp.path,'manifest.json')
  writeFileSync(path,serialize(next))
  assert.throws(()=>check120(temp.path),/Wrong Syrtis installation manifest/)
  assert.throws(()=>check124(temp.path),/Missing file bin\//)
  writeFileSync(path,serialize(previous))
  assert.throws(()=>check124(temp.path),/Wrong Syrtis installation manifest/)
})

test('T635 refuses a different Player edition or aliased field sources before creating a kit',()=>{
  using temp=mkdtempDisposableSync(join(tmpdir(),'neroxis-reject-124-'))
  const root=join(temp.path,'source'),out=join(temp.path,'out')
  const inputs=sevenFields.map(t=>join(temp.path,'gen'+t.slots))
  for(const path of [root,...inputs])mkdirSync(path)
  const before=readdirSync(temp.path)
  writeFileSync(join(root,'manifest.json'),serialize(catalog120()))
  assert.throws(()=>plan124(root))
  assert.throws(()=>verify124(root))
  assert.throws(()=>install124(out,root,...inputs.slice(1)),/seven generated roots/)
  assert.throws(()=>install124(out,root,...inputs.with(1,inputs[0])),/Overlapping installation paths/)
  for(const source of [root,...inputs])assert.throws(()=>install124(join(source,'out'),root,...inputs),/Overlapping installation paths/)
  assert.deepEqual(readdirSync(temp.path),before)
})
