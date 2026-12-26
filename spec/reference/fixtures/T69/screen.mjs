import assert from 'node:assert/strict'
import { readFileSync,mkdirSync,writeFileSync } from 'node:fs'
import { join,resolve,dirname } from 'node:path'
import { hash,tsv,scan } from './checks.mjs'

const argv=process.argv.slice(2)
assert.equal(argv.length,6,'screen.mjs ENGINE_DIR BUILD HISTORY CAPS NATURAL NEW_LAB_SUBDIR')
const [engine,build,history,caps,natural,out]=argv.map(p=>resolve(p))
assert.equal(dirname(out),resolve(import.meta.dirname,'..'))
const bytes=(dir,file)=>readFileSync(join(dir,file))
const json=(dir,file)=>JSON.parse(bytes(dir,file))
const tool=json(build,'receipt.json')
const sources=Object.fromEntries([
  'server/ServerMain.cpp','moho/sim/SimDriver.cpp','moho/sim/SimTick.cpp','moho/sim/SimChecksum.inl',
  'moho/net/CClientManagerImpl.cpp','moho/net/CClientBase.cpp','moho/net/CLocalClient.cpp',
  'moho/misc/CDecoder.cpp','headless/ReplayRunner.cpp'
].map(file=>[file,hash(bytes(engine,'src/'+file))]))
assert.equal(tool.source.driver,sources['moho/sim/SimDriver.cpp'])
assert.equal(tool.source.server,sources['server/ServerMain.cpp'])
assert.equal(hash(bytes(build,'server_x64.exe')),tool.binary)
assert.equal(hash(bytes(build,'objects.json')),tool.objects)
const rows=[],roles=[]
const commandPins=[]
let arms
for(const where of [caps,natural]){
  const closed=where===natural
  const result=json(where,'summary.json')
  const plan=json(where,'plan.json')
  assert.equal(result.feature.sha256,tool.binary)
  assert.equal(result.manifestSha256,plan.manifestSha256)
  assert.deepEqual(result.pins,plan.pins)
  assert.deepEqual(plan.plan.map(p=>p.id),result.rows.map(r=>r.id))
  commandPins.push({field:closed?'A13':'A12',manifest:plan.manifestSha256,match:plan.matchSha256,pins:plan.pins})
  for(const r of result.rows){
    const dir=join(where,r.id)
    assert.deepEqual(json(dir,'verdict.json'),r)
    const raw=bytes(dir,(closed?'server':'result')+'/game.scfareplay')
    assert.equal(raw.length,r.capture.bytes)
    assert.equal(hash(raw),r.capture.sha256)
    const f=scan(raw,raw.length-(4+7*r.advanceCount+23*r.reports.length))
    assert.deepEqual(r.reports,f.reports)
    assert.equal(r.advanceCount,f.n)
    const {states,checks,reports}=r.diagnostic
    assert(!states.differences && !checks.differences)
    for(const role of ['server','reader']){
      const notices=r.warnings[role]
      const c={test:r.id,role,archetypes:r.archetypes.join(',')}
      for(const k of ['checksum','missingMesh','selector','aiFault','preferences','discardedObject','locationLookup','otherFault','otherWarning'])c[k]=notices[k]??0
      assert(Object.keys(notices).every(k=>Object.hasOwn(c,k)))
      roles.push(c)
    }
    rows.push({test:r.id,field:closed?'A13':'A12',mode:r.mode,limit:r.limit,end:states.live-1,strict:r.passed,
      waited:r.wait??'-',advances:r.advanceCount,states:states.live,checks:checks.live,tail_states:states.tail,tail_checks:checks.tail,
      reports:reports.total,covered:reports.covered,missing:reports.missing.join(',')||'-',extra:reports.extra.join(',')||'-',
      lags:r.reports.map(x=>x.priorAdvances-x.beat).join(','),last:r.reports.at(-1).beat,prior:r.reports.at(-1).priorAdvances,
      states_sha256:r.statesSha256,checks_sha256:r.checksSha256,bytes:r.capture.bytes,recording_sha256:r.capture.sha256,
      registry:r.registry.registrations,models:r.access.models,commanders:r.access.commanders.join(','),
      ...r.access.operations})
  }
  if(closed)arms=result.rows.map(r=>{
    const o=r.outcomes
    return {test:r.id,end:o.lastBeat,frames:o.frames,sync_bytes:o.syncBytes,
      reader_states_sha256:r.readerStates,reader_checks_sha256:r.readerChecks,
      lanes_bytes:o.lanes.bytes,lanes_sha256:o.lanes.sha256,dump_bytes:o.dump.bytes,dump_sha256:o.dump.sha256,
      results:o.players.map(p=>p.result).join(','),beats:o.players.map(p=>p.beat).join(','),built:r.built.join(',')}
  })
}
mkdirSync(out)
const tables={'positions.tsv':bytes(history,'positions.tsv').toString('utf8'),'native.tsv':tsv(rows),
  'warnings.tsv':tsv(roles),'outcomes.tsv':tsv(arms)}
const digests={}
for(const [file,body] of Object.entries(tables)){
  assert(!/(?:[A-Za-z]:[\\/]|https?:\/\/|\.work[\\/]|\\Users\\)/.test(body))
  writeFileSync(join(out,file),body,{flag:'wx'})
  digests[file]=hash(body)
}
const summary={sources,tool,commandPins,digests}
writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
console.log(digests)
