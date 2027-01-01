import assert from 'node:assert/strict'
import { mkdirSync, mkdtempDisposableSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { catalog as desktop } from '../../spec/reproduction/desktop.mjs'
import { table } from '../../tools/differential/tables.mjs'
import { sha256 } from '../../tools/files.mjs'
import { sevenFields, syrtisProvider, syrtisRevision } from '../../tools/neroxis-field.mjs'
import { rosterPlan } from '../../tools/neroxis-rosters.mjs'

const spec=file=>new URL('../../spec/'+file,import.meta.url)
const serialize=object=>JSON.stringify(object,null,2)+'\n'
const total=files=>files.reduce((n,r)=>n+r.bytes,0)

export function verifyFieldInstallation(kit,old,revisions,changed) {
  const {fixture,version}=kit
  test(fixture+' selects distinct installations for the same seven generated fields',()=>{
    const current=syrtisRevision('reproduction-sim-'+version+'-syrtis')
    const base=desktop('sim-'+version),next=kit.catalog(),previous=old.catalog()
    const edition=JSON.parse(readFileSync(spec('forms/sim-'+version+'/edition.json')))
    assert.equal(kit.base,edition.manifest_sha256)
    assert.equal(kit.player,kit.pins.player)
    assert.equal(syrtisProvider(kit.base),undefined)
    assert.equal(syrtisProvider(sha256(serialize(base))),undefined)
    for(const role of ['player','independent']){
      assert.equal(syrtisProvider(kit.pins[role]),current)
      assert.notEqual(syrtisProvider(old.pins[role]),current)
    }
    assert.equal(sha256(serialize(next)),kit.pins.independent)
    assert.equal(sha256(serialize(previous)),old.pins.independent)
    const verified=table(spec('reference/fixtures/'+fixture+'/verification.tsv'))
    assert.deepEqual(verified.map(t=>[t.installation,t.manifestSHA256,+t.files,+t.bytes,+t.scenarios]),[
      [old.fixture+'-Player',old.pins.player,6666,old.playerBytes,68],
      [fixture+'-Player',kit.pins.player,6666,kit.playerBytes,68],
      [fixture+'-Independent',kit.pins.independent,6652,kit.independentBytes,68],
    ])
    assert.equal(current.revision,next.revision)
    assert.deepEqual(next.scenarios,previous.scenarios)
    assert.deepEqual(next.scenarios.slice(61),sevenFields)
    assert.equal(current.fields,sevenFields)
    const generated=next.files.filter(r=>r.source==='reproduction')
    assert.deepEqual([generated.length,total(generated)],[current.generated,current.bytes])
    assert.deepEqual([next.files.length,total(next.files)],[6652,kit.independentBytes])
    const prior=new Map(previous.files.map(r=>[r.path,r]))
    assert.deepEqual(next.files.map(r=>r.path),[...prior.keys()])
    const changes=next.files.filter(r=>prior.get(r.path).sha256!==r.sha256)
    const updates=new Map()
    for(const revision of revisions){
      for(const edit of table(spec('reproduction/sim-'+revision+'-changes.tsv'))){
        assert(prior.has(edit.path))
        updates.set(edit.path,edit)
      }
    }
    assert.equal(updates.size,changed)
    const expected=next.files.filter(row=>updates.has(row.path)).map(row=>updates.get(row.path))
    assert.deepEqual(changes.map(({path,bytes,sha256})=>({path,bytes:String(bytes),sha256})),expected)
    for(const r of table(spec('reference/fixtures/T599/setups.tsv'))){
      const now=rosterPlan(next,r.case),old=rosterPlan(previous,r.case)
      assert.equal(sha256(JSON.stringify(now.request,null,2)),r.requestSHA256)
      assert.equal(now.match.length,+r.matchBytes)
      assert.deepEqual(now.match,old.match)
    }
    using temp=mkdtempDisposableSync(join(tmpdir(),'neroxis-'+version+'-'))
    const path=join(temp.path,'manifest.json')
    writeFileSync(path,serialize(next))
    assert.throws(()=>old.check(temp.path),/Wrong Syrtis installation manifest/)
    assert.throws(()=>kit.check(temp.path),/Missing file bin\//)
    writeFileSync(path,serialize(previous))
    assert.throws(()=>kit.check(temp.path),/Wrong Syrtis installation manifest/)
  })

  test(fixture+' refuses a different Player edition or aliased field sources before creating a kit',()=>{
    using temp=mkdtempDisposableSync(join(tmpdir(),'neroxis-reject-'+version+'-'))
    const root=join(temp.path,'source'),out=join(temp.path,'out')
    const inputs=sevenFields.map(t=>join(temp.path,'gen'+t.slots))
    for(const path of [root,...inputs])mkdirSync(path)
    const before=readdirSync(temp.path)
    writeFileSync(join(root,'manifest.json'),serialize(old.catalog()))
    assert.throws(()=>kit.plan(root))
    assert.throws(()=>kit.verify(root))
    assert.throws(()=>kit.install(out,root,...inputs.slice(1)),/seven generated roots/)
    assert.throws(()=>kit.install(out,root,...inputs.with(1,inputs[0])),/Overlapping installation paths/)
    for(const source of [root,...inputs])assert.throws(()=>kit.install(join(source,'out'),root,...inputs),/Overlapping installation paths/)
    assert.deepEqual(readdirSync(temp.path),before)
  })
}
