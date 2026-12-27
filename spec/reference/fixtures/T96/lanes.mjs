import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isAbsolute,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {project} from './fixture.mjs'

const {packets} = await import(pathToFileURL(resolve(project,'tools/combat-evidence.mjs')))
const lines = text => text.replace(/\r?\n$/,'').split(/\r?\n/)
const read = path => {
  assert.ok(isAbsolute(path),'Use absolute private file paths')
  return readFileSync(path,'utf8')
}

function samples(text,step) {
  const pattern = step === 1 ? /^(\d+)[ \t]+([a-f0-9]{16})$/i : /^(\d+)[ \t]+([a-f0-9]{32})$/i
  return lines(text).map((line,i) => {
    const match = pattern.exec(line)
    assert.equal(match?.[1],String(i*step),'Missing or malformed sample at '+i*step)
    return match[2].toLowerCase()
  })
}

export function pair({server,reader,states,checks,replayStates,replayChecks,views,entries}) {
  for (const role of [server,reader]) {
    assert.ok(role.observations === 'tagged rows as predicted' && role.rows === 98 &&
      role.clock?.rows === 33 && role.clock.setupWait === 4,'Need two qualified T96 role results')
    for (const digest of [role.receipt,role.events,role.log,role.clock.receipt])
      assert.match(digest,/^[a-f0-9]{64}$/)
    for (const id of [role.owner,role.parcel]) {
      assert.ok(typeof id === 'string' && /^(?:0|[1-9][0-9]{0,9})$/.test(id) &&
        Number(id) <= 0xffffffff,'Invalid entity ID')
    }
    assert.notEqual(role.owner,role.parcel)
  }
  for (const key of ['arm','receipt','events','owner','parcel'])
    assert.equal(server[key],reader[key],'Role disagreement on '+key)
  assert.equal(server.clock.receipt,reader.clock.receipt)
  const live = samples(states,1), scheduled = samples(checks,50)
  const replay = samples(replayStates,1), recorded = samples(replayChecks,50)
  assert.equal(live.length,33)
  assert.equal(scheduled.length,1)
  assert.equal(recorded.length,Math.ceil(replay.length/50))
  for (const [i,digest] of live.entries()) assert.equal(replay[i],digest,'State disagreement at '+i)
  assert.equal(recorded[0],scheduled[0],'Check disagreement at 0')
  const count = lines(views).length
  assert.ok(count>=33,'Missing packet')
  const parsed = packets(views,entries,count)
  return {arm:server.arm,clock:server.clock.receipt,owner:server.owner,parcel:server.parcel,
    state:live,check:scheduled[0],view:parsed.views.slice(0,33),entries:parsed.entries.slice(0,33),
    tails:{states:replay.length-33,checks:recorded.length-1,views:count-33}}
}

export function differences(base,trial) {
  assert.equal(base.arm,'base')
  for (const key of ['clock','owner','parcel','check']) assert.equal(base[key],trial[key],'Unequal '+key)
  const changes = {state:[],view:[],entry:[]}
  const parcel = 'e '+Number(base.parcel).toString(16).padStart(8,'0')
  for (let t=0;t<=32;t++) {
    for (const lane of ['state','view']) if (base[lane][t] !== trial[lane][t]) changes[lane].push(t)
    const before = base.entries[t], after = trial.entries[t]
    assert.equal(before.length,after.length,'Entry count at '+t)
    for (const [i,row] of before.entries()) {
      const key = row.slice(0,10)
      assert.equal(key,after[i].slice(0,10),'Entry key at '+t+' index '+i)
      if (row !== after[i]) changes.entry.push({t,i,key,parcel:key===parcel})
    }
  }
  const first = [changes.state[0] ?? null,changes.view[0] ?? null,changes.entry[0]?.t ?? null]
  return {arm:trial.arm,first,changes,tails:trial.tails}
}

export function qualify(result,load=null) {
  const {arm,first,changes} = result
  if (arm === 'spare') return assert.deepEqual(first,[null,null,null],'Spare motion published')
  if (arm === 'load') assert.ok(first.every(t => t === 8 || t === 9),'Expected publication at beat 8 or 9')
  else {
    assert.ok(arm === 'fine' && load?.arm === 'load','Fine requires the measured load comparison')
    qualify(load)
    assert.deepEqual(first,load.first.map(t => t+1),'Fine publication delay')
  }
  assert.ok(changes.entry.filter(row => row.t === first[2]).every(row => row.parcel),
    'First changed entries must be parcel updates')
}

function fromManifest(path) {
  const manifest = JSON.parse(read(path))
  const role = key => JSON.parse(read(manifest[key]))
  const paths = ['states','checks','replayStates','replayChecks','views','entries']
  return pair({server:role('server'),reader:role('reader'),
    ...Object.fromEntries(paths.map(key => [key,read(manifest[key])]))})
}

if (import.meta.main) {
  const [basePath,trialPath,loadPath,...extra] = process.argv.slice(2)
  assert.ok(basePath && !extra.length,'node lanes.mjs BASE [TRIAL [LOAD]]')
  const base = fromManifest(basePath)
  assert.equal(base.arm,'base')
  console.log(JSON.stringify({arm:base.arm,tails:base.tails}))
  if (trialPath) {
    const result = differences(base,fromManifest(trialPath))
    console.log(JSON.stringify(result))
    assert.equal(Boolean(loadPath),result.arm==='fine','Supply LOAD only for fine')
    qualify(result,loadPath ? differences(base,fromManifest(loadPath)) : null)
  }
}
