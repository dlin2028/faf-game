import assert from 'node:assert/strict'
import { sha256 } from '../../tools/files.mjs'

// Hash the three documented record types directly from counts, offsets and delivered checks.
export function checkCommands(side, w, reports) {
  const select = Buffer.from([1, 4, 0, w.source])
  const advance = Buffer.from([0, 7, 0, 1, 0, 0, 0])
  const commands = n => Buffer.concat([select, Buffer.alloc(n * advance.length, advance)])
  assert.equal(sha256(commands(w.end)), w.throughEndCommandSHA256)
  assert.equal(sha256(commands(w.advances)), w.commandSHA256)
  const raw = [select]
  let cursor = 0
  const delivered = reports.map((r, i) => {
    const beat = +r.beat
    const priorAdvances = +r[side + '_prior_advances']
    const offset = +r[side + '_offset']
    assert(Number.isInteger(priorAdvances) && priorAdvances >= cursor && priorAdvances < w.advances)
    assert.equal(offset, w.rawHeaderBytes + select.length + 7 * priorAdvances + 23 * i)
    const record = Buffer.alloc(23)
    record.set([3, 23, 0])
    record.write(r[side], 3, 16, 'hex')
    record.writeUInt32LE(beat, 19)
    raw.push(Buffer.alloc((priorAdvances - cursor) * 7, advance), record)
    cursor = priorAdvances
    return { beat, priorAdvances, digest: r[side], source: w.source }
  })
  raw.push(Buffer.alloc((w.advances - cursor) * 7, advance))
  const region = Buffer.concat(raw)
  assert.equal(region.length + w.rawHeaderBytes, w.replay.bytes)
  assert.equal(sha256(region), w.rawCommandRegionSHA256)
  return delivered
}

const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'

export function checkRoster(w, request, built, winners) {
  const n = built.length
  assert.equal(w.seed,request.seed)
  assert.deepEqual(w.options,{ ...request.options,ScenarioFile:request.scenarioFile,ScfaSimFixes:fixes })
  assert.deepEqual([w.fixes,w.source,w.armies.length],[fixes,0,n+2])
  assert.equal(request.players.length,n)
  assert.deepEqual(w.armies.slice(0,n),request.players.map(({ army,name,faction,team,personality }) => ({
    id:army-1, ownerIDPresent:false, human:false, ready:true, armyColor:army, playerColor:army,
    name:'ARMY_' + army, player:name, team, faction, start:army, civilian:false, personality, sources:[]
  })))
  assert.deepEqual(w.armies.slice(n),['ARMY_17','NEUTRAL_CIVILIAN'].map((name,i) => ({
    id:n+i, ownerIDPresent:false, human:false, ready:false, armyColor:1, playerColor:1,
    name, player:'civilian', team:1, faction:5, start:1, civilian:true, personality:'', sources:[]
  })))
  assert.deepEqual(w.players,request.players.map(({ army,name,team },i) => ({
    name,army,team,human:false,built:built[i],result:winners.includes(army) ? 'victory 10':'defeat -10'
  })))
}
