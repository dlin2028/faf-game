import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import test from 'node:test'
import pins from '../../../reproduction/pins.json' with {type:'json'}
import first from './01.json' with {type:'json'}
import success from './02.json' with {type:'json'}

const roles = ['host', 'guest']
const plans = [
  '5c88b42dee5638b2376bedea3a0dfb19a97989021f58c6d43a6cbe4ec833b73f',
  '1b3fc2cb64bdaf7468c5b6505609118804ae7aea51721cb17f5d794022831fd4',
]

test('the unsynchronized first attempt remains a failed partial capture', () => {
  assert.equal(first.cause, 'non-loopback TCP')
  assert.deepEqual(first.settings, [0,0,0])
  for (const [i,key] of roles.entries()) {
    const r = first[key]
    assert.deepEqual([r.manifest,r.exitRaw,r.steps,r.assigned,r.result,r.noAutoSignIn],
      [pins.reproduction,4294967295,plans[i],false,false,true])
    assert.deepEqual([r.launch,r.menu,r.update],[i === 0,i === 1,i === 1])
    assert.equal(r.relativeRequestMs, i === 0 ? 0 : 26716)
  }
  assert.equal(first.host.capture.bytes,3680)
  assert.equal(first.guest.capture,null)
  assert.equal(first.guest.untilRequestMs,18137)
})

function verify({installation,strict,result:r,status}) {
  assert.deepEqual(installation,{sha256:pins.reproduction,files:6467,bytes:3463862790,diagnostic:true})
  assert.equal(strict,true)
  assert.deepEqual([r.map,r.seed,r.version,r.content,r.discovery],
    ['silence_ridge.v0001',18261046,3840,'08648a5f2f4a571b','loopback'])
  assert.deepEqual(r.moves.map(m=>[m.source,m.entity,m.beat]),[[1,1048576,100],[0,0,110]])
  assert.deepEqual([r.toggle,r.defeat,r.victory,r.statisticsTick,r.end,r.commonThrough],
    [138,213,265,291,295,295])
  assert.deepEqual([r.completed,r.identicalCommands,r.matchingStates,r.firstDifferentState,r.reorderedTables],
    [true,true,298,null,5])
  assert.equal(r.digests.length,6)
  assert.equal(r.checks,r.digests.length)
  const output = r.digests.map((d,i)=>i*50+' '+d+'\r\n').join('')
  assert.notEqual(r.host.sha256,r.guest.sha256)
  assert.notEqual(r.host.headerSha256,r.guest.headerSha256)
  assert.deepEqual(status.host.access,status.guest.access)
  assert.deepEqual(status.host.reader['ordinals.txt'],status.guest.reader['ordinals.txt'])
  for(const key of ['commandBytes','commandSha256','stateSha256','digestSha256']) {
    assert.equal(r.host[key],r.guest[key])
  }
  for(const [i,key] of roles.entries()){
    const lane=r[key]
    const {capture,steps,reader,registry,access,exits}=status[key]
    assert.deepEqual(exits,[0,0])
    assert.deepEqual(capture,{bytes:lane.size,sha256:lane.sha256})
    assert.equal(lane.size,lane.headerBytes+lane.commandBytes)
    assert.deepEqual(steps,{bytes:i ? 497 : 550,sha256:plans[i]})
    assert.deepEqual([lane.states,lane.advances,lane.reports,lane.sameBeat,lane.warnings,lane.missingReports],
      [r.end+3,300,2*r.checks,7,10,[]])
    assert.equal(registry.registrations,5334)
    assert.equal(reader['ordinals.txt'].sha256,'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0')
    assert.equal(lane.stateSha256,reader['state.txt'].sha256)
    assert.equal(lane.digestSha256,reader['digests.txt'].sha256)
    assert.equal(lane.digestSha256,hash('sha256',output))
    assert.deepEqual(access.packages,['effects','env','loc','lua','meshes','projectiles','units'])
    assert.deepEqual([access.scripts,access.probes,access.content,access.models],[15,8,14,5])
  }
}

test('every scheduled report and replay state on the coordinated pair',()=>verify(success))

for(const [label,change] of Object.entries({
  manifest:d=>d.installation.sha256=pins.production,
  role:d=>d.result.moves[1].source=1,
  state:d=>d.result.host.stateSha256='a'.repeat(64),
  order:d=>d.status.host.registry.registrations--,
  pairedFiles:d=>d.result.guest.sha256=d.result.host.sha256,
  closure:d=>d.result.end=291,
  steps:d=>d.status.guest.steps.sha256=plans[0],
  coverage:d=>d.result.guest.reports--,
  missing:d=>d.result.host.missingReports.push({source:0,beat:0}),
  exit:d=>d.status.host.exits[1]=1,
  package:d=>d.status.guest.access.packages.pop(),
  verdict:d=>d.strict=false,
})) test('reject a changed L07 '+label,()=>{
  const sample=structuredClone(success)
  change(sample)
  assert.throws(()=>verify(sample),assert.AssertionError)
})
