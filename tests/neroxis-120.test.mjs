import assert from 'node:assert/strict'
import { mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { catalog as desktop } from '../spec/reproduction/desktop.mjs'
import { catalog118, catalog120, check118, check120 } from '../spec/reproduction/syrtis.mjs'
import { table } from '../tools/differential/tables.mjs'
import { sha256 } from '../tools/files.mjs'
import { sevenFields, syrtis118Pins, syrtis120Pins, syrtisProvider, syrtisRevision } from '../tools/neroxis-field.mjs'
import { install120, neroxis120, plan120, verify120 } from '../tools/neroxis-library.mjs'
import { base120 } from '../tools/neroxis-player.mjs'
import { rosterPlan } from '../tools/neroxis-rosters.mjs'

const spec=file=>new URL('../spec/'+file,import.meta.url)
const serialize=object=>JSON.stringify(object,null,2)+'\n'
const total=files=>files.reduce((n,r)=>n+r.bytes,0)

test('T615 selects distinct installations for the same seven generated fields',()=>{
  const current=syrtisRevision('reproduction-sim-120-syrtis')
  const base=desktop('sim-120'),next=catalog120(),previous=catalog118()
  const edition=JSON.parse(readFileSync(spec('forms/sim-120/edition.json')))
  assert.equal(base120,edition.manifest_sha256)
  assert.equal(neroxis120,syrtis120Pins.player)
  assert.equal(syrtisProvider(base120),undefined)
  assert.equal(syrtisProvider(sha256(serialize(base))),undefined)
  for(const role of ['player','independent']){
    assert.equal(syrtisProvider(syrtis120Pins[role]),current)
    assert.notEqual(syrtisProvider(syrtis118Pins[role]),current)
  }
  assert.equal(sha256(serialize(next)),syrtis120Pins.independent)
  assert.equal(sha256(serialize(previous)),syrtis118Pins.independent)
  assert.equal(current.revision,next.revision)
  assert.deepEqual(next.scenarios,previous.scenarios)
  assert.deepEqual(next.scenarios.slice(61),sevenFields)
  assert.equal(current.fields,sevenFields)
  const generated=next.files.filter(r=>r.source==='reproduction')
  assert.deepEqual([generated.length,total(generated)],[current.generated,current.bytes])
  assert.deepEqual([next.files.length,total(next.files)],[6652,3558237151])
  const prior=new Map(previous.files.map(r=>[r.path,r]))
  assert.deepEqual(next.files.map(r=>r.path),[...prior.keys()])
  const changes=next.files.filter(r=>prior.get(r.path).sha256!==r.sha256)
  const expected=table(spec('reproduction/sim-120-changes.tsv'))
  assert.equal(expected.length,7)
  assert.deepEqual(changes.map(({path,bytes,sha256})=>({path,bytes:String(bytes),sha256})),expected)
  for(const r of table(spec('reference/fixtures/T599/setups.tsv'))){
    const now=rosterPlan(next,r.case),old=rosterPlan(previous,r.case)
    assert.equal(sha256(JSON.stringify(now.request,null,2)),r.requestSHA256)
    assert.equal(now.match.length,+r.matchBytes)
    assert.deepEqual(now.match,old.match)
  }
  using temp=mkdtempDisposableSync(join(tmpdir(),'neroxis-120-'))
  const path=join(temp.path,'manifest.json')
  writeFileSync(path,serialize(next))
  assert.throws(()=>check118(temp.path),/Wrong Syrtis installation manifest/)
  assert.throws(()=>check120(temp.path),/Missing file bin\//)
  writeFileSync(path,serialize(previous))
  assert.throws(()=>check120(temp.path),/Wrong Syrtis installation manifest/)
})

test('T615 refuses a different Player edition or aliased field sources before creating a kit',()=>{
  using temp=mkdtempDisposableSync(join(tmpdir(),'neroxis-reject-120-'))
  const root=join(temp.path,'source'),out=join(temp.path,'out')
  const inputs=sevenFields.map(t=>join(temp.path,'gen'+t.slots))
  for(const path of [root,...inputs])mkdirSync(path)
  const before=readdirSync(temp.path)
  writeFileSync(join(root,'manifest.json'),serialize(catalog118()))
  assert.throws(()=>plan120(root))
  assert.throws(()=>verify120(root))
  assert.throws(()=>install120(out,root,...inputs.slice(1)),/seven generated roots/)
  assert.throws(()=>install120(out,root,...inputs.with(1,inputs[0])),/Overlapping installation paths/)
  for(const source of [root,...inputs])assert.throws(()=>install120(join(source,'out'),root,...inputs),/Overlapping installation paths/)
  assert.deepEqual(readdirSync(temp.path),before)
})
