import assert from 'node:assert/strict'
import { atlas } from '../generators/map/atlas.mjs'
import { scenarios } from '../generators/maps.mjs'
import { sequence } from '../spec/reference/audit.mjs'
import { auditAccess } from './access.mjs'
import { compare as difference, playback, samples } from './construction-evidence.mjs'
import { matchPlan } from './match.mjs'
import { readReplay, scrKeys } from './replay.mjs'
import { readTable } from './runtime.mjs'
import { notices } from './trial.mjs'

const beats = 76
const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const commanders = ['uel0001','ual0001','url0001','xsl0001']

export function referenceCases(starts, states) {
  const groups = Object.groupBy(states,row=>row.scenario)
  const keys = atlas.map(p=>p.source).sort()
  assert.deepEqual(starts.map(s=>s.scenario).sort(),keys)
  assert.deepEqual(Object.keys(groups).sort(),keys)
  const references = new Map()
  for (const row of starts) {
    assert.equal(row.server_packets, String(beats))
    assert.equal(row.all_states_through_75,'true')
    assert.equal(row.game_ended,'false')
    const checks = [row.startup,row.beat50]
    for (const check of checks) assert.match(check,/^[a-f0-9]{32}$/)
    const states = groups[row.scenario]
    sequence(states,beats-1,false)
    references.set(row.scenario,{checks,states:states.map(s=>s.state_digest)})
  }
  return references
}

export function plan(labels = [], duel = false) {
  assert.deepEqual(atlas.map(p => p.case), Array.from({length:54},(_,i) => 'A' + String(i+1).padStart(2,'0')))
  assert.equal(atlas.reduce((n,p) => n + p.slots, 0), 277)
  assert.equal(new Set(labels).size, labels.length, 'Duplicate atlas case')
  const selected = labels.length ? labels.map(label => {
    const profile = atlas.find(p => p.case === label)
    assert(profile, 'Unknown atlas case ' + label)
    return profile
  }) : atlas
  const references = duel && referenceCases(readTable('fixtures/T02/starts'),readTable('fixtures/T02/states'))
  const requests = selected.map(({ id, slots }) => ({
    scenario:id, seed:9821, limit:beats-1, players:Array.from({length:duel ? 2 : slots},(_,i) => ({
      faction: i % 4 + 1, team: i % 2 + 2, personality: i % 2 ? 'adaptive' : 'easy'
    }))
  }))
  return matchPlan(requests, scenarios).map((item,i) => {
    const profile = selected[i]
    assert.equal(item.request.scenarioFile, '/maps/' + profile.id + '.v0001/' + profile.id + '_scenario.lua')
    assert.equal(profile.order.length, profile.slots)
    return { profile, ...item, reference:duel ? references.get(profile.source) : undefined }
  })
}

export function serverResult({ profile, request }, result) {
  assert.equal(result.error, '', 'Server error ' + result.error)
  assert.equal(result.ended, false, 'Unexpected game end at beat ' + result.lastBeat)
  assert.equal(result.stoppedBy, '--stop-beat')
  assert.equal(result.lastBeat, request.limit)
  assert.equal(result.beats, request.limit+1)
  assert.equal(result.map, request.map)
  assert.equal(result.name, profile.title)
  assert.deepEqual(result.players, request.players.map(({army,name,team}) => ({
    army, name, team, human:false, result:''
  })))
  if (result.stats != null) assert(Array.isArray(result.stats), 'Invalid server stats')
  if (result.stats?.length) {
    assert.deepEqual(result.stats.map(({name,type,faction}) => ({name,type,faction})),
      request.players.map(({name,faction}) => ({name,type:'AI',faction})))
  }
  return { ended:result.ended, stoppedBy:result.stoppedBy, lastBeat:result.lastBeat, stats:result.stats?.length ?? 0 }
}

export function recording({ profile, request, mode }, bytes, identity) {
  const { map, scenarioFile, options, seed, players } = request
  const beats = request.limit + 1
  const matrix = mode==='matrix'
  if (matrix) {
    assert(['true','false'].includes(options.CheatsEnabled),'Expected a typed CheatsEnabled setting')
    assert(['Off','On'].includes(options.FafInstantAssist),'Expected a typed FafInstantAssist setting')
  }
  const testFlag = matrix && options.CheatsEnabled==='true'
  const instant = matrix && options.FafInstantAssist==='On'
  const stem = map.slice(0,-6)
  const { title, description, side, rush, order } = profile
  const slots = Object.fromEntries(order.map((name,i) => [i+1,name]))
  const scenario = {
    name:title, description, type:'skirmish', preview:'', map_version:1, starts:true,
    size:{1:side,2:side}, map, save:stem+'_save.lua', script:stem+'_script.lua',
    reclaim:{1:0,2:0}, norushradius:rush,
    Configurations:{ standard:{ teams:{1:{name:'FFA',armies:slots}}, customprops:{} } },
    Options:{ ...options, ScenarioFile:scenarioFile, ScfaSimFixes:instant ? fixes+',InstantAssist' : fixes }
  }
  const expected = { sha256:identity.sha256, size:identity.bytes, seed, version:3840, terrain:map,
    scenario, cheats:Number(testFlag), mods:{}, sources:[{id:0,name:'server',timeoutBudget:-1}] }
  const { container, header, stream, records, counts, reports, closure, issues } =
    readReplay(bytes,{profile:'advance-eof',expected,diagnostic:testFlag || instant})
  const diagnostics = []
  if (instant) {
    diagnostics.push({code:'UNSUPPORTED',offset:header.offsets.scenario,message:'FafInstantAssist'},
      {code:'UNSUPPORTED',offset:header.offsets.scenario,message:'simulation fixes conflict with producer or version'})
  }
  if (testFlag) diagnostics.push({code:'UNSUPPORTED',offset:header.offsets.cheats,message:'cheats enabled'})
  assert.deepEqual(issues,diagnostics)
  assert.equal(container.encoding, 'raw')
  assert(closure.finalAdvance, 'Unexpected end of server recording')
  assert.deepEqual(scrKeys(header.scenario.size).sort(), [1,2])
  assert.deepEqual(scrKeys(header.scenario.reclaim).sort(), [1,2])
  const { teams } = header.scenario.Configurations.standard
  assert.deepEqual(scrKeys(teams), [1])
  assert.deepEqual(scrKeys(teams[1].armies).sort(), order.map((_,i) => i+1))
  assert.equal(header.armies.length, players.length)
  for (const [i,{army,name,team,faction,personality}] of players.entries()) {
    const {id,setup,sources} = header.armies[i]
    assert.equal(id,i)
    assert.deepEqual(sources,[])
    assert.deepEqual({...setup}, {
      PlayerName:name, ArmyName:order[i], Human:false, Civilian:false, AIPersonality:personality,
      Faction:faction, Team:team, StartSpot:army, Ready:true, PlayerColor:army, ArmyColor:army,
      MEAN:1500, DEV:500, PL:1000, NG:100, DIV:'', Country:'', Clan:'', BadMap:false
    })
  }
  assert.deepEqual(stream.selected,[0])
  assert.equal(records[0].name, 'SetCommandSource')
  assert(records.every(r => ['SetCommandSource','Advance','VerifyChecksum'].includes(r.name)), 'Unexpected command')
  const advances = counts.Advance
  assert(advances >= beats && advances <= beats + 98 && advances === stream.advances[1] &&
    advances === stream.delta, 'Advance coverage')
  assert.equal(reports.length, Math.ceil(beats/50), 'Incomplete VerifyChecksum coverage')
  for (const [i,r] of reports.entries()) {
    assert.equal(r.beat, i * 50, 'Unexpected VerifyChecksum beat')
    assert(r.source === 0 && (r.priorAdvances === r.beat || (r.beat > 0 && r.insideWindow)), 'Invalid checksum source or timing')
    if (matrix) assert(r.priorAdvances-r.beat<=127, 'Late matrix report')
  }
  return { advances, reports, order:header.armies.map(a => a.setup.ArmyName), ...(issues.length ? {issues} : {}) }
}

export function compare({ request }, stream, live, reader) {
  const beats = request.limit + 1
  const count = playback(reader.stdout, request.players.length, stream.advances)
  const states = samples(live.states, beats, 1)
  const checks = samples(live.checks, beats, 50)
  const replayStates = samples(reader.states, count, 1)
  const replayChecks = samples(reader.checks, count, 50)
  for (const [i,state] of states.entries()) {
    if (i % 50 === 0) {
      const k = i / 50
      assert.equal(stream.reports[k].digest, checks[k], 'VerifyChecksum differs at beat ' + i)
      assert.equal(replayChecks[k], checks[k], 'Reader check differs at beat ' + i)
    }
    assert.equal(replayStates[i], state, 'Reader state differs at beat ' + i)
  }
  return { states:states.length, checks:checks.length, extraStates:count-beats, extraChecks:replayChecks.length-checks.length }
}

export function t02({ profile, reference }, live) {
  assert(reference,'T02 requires a two-seat comparison plan')
  return {
    source:profile.source,
    states:difference(reference.states,samples(live.states,beats,1)),
    checks:difference(reference.checks,samples(live.checks,beats,50),50)
  }
}

export function roles(log, { profile, request }) {
  const names = pattern => [...log.matchAll(pattern)].map(m=>m[1])
  const order = profile.order.slice(0,request.players.length)
  assert.deepEqual(names(/^info: CreateArmy group (\S+)$/gm),order, 'Army creation order')
  assert.deepEqual(names(/^debug: Detected an AI with skirmish systems: (\S+), enabling AI functionality$/gm),
    order, 'AI participants')
  const roles = [...log.matchAll(/^info: \*AI DEBUG: ARMY[ \t]+(\d+)[ \t]+: Initiating Archetype using (\S+)$/gm)]
  assert.deepEqual(roles.map(m=>Number(m[1])),order.map((_,i)=>i+1),'AI archetype slots')
  return roles.map(m=>m[2])
}

export function warnings(log) {
  for (const line of log.split(/\r?\n/)) {
    assert(!/^(?:\s*\[[^\]]+\])*\s*\[?(?:fatal|error|exception|desync(?!-reports\b)|mismatch|timed out|setup fail(?:ed|ure))\b/i.test(line) &&
      !/\b(?:errors?|desync-reports|mismatches)\s*[:=]\s*[1-9]\d*\b|\b[1-9]\d*\s+(?:errors?|desyncs?)\b|\b(?:crash|timeout)=True\b/i.test(line),
    'Engine failure ' + line.slice(0,200))
  }
  return notices(log)
}

export function access(trace, context, { request }) {
  const summary = auditAccess(trace, { ...context, map:request.map })
  const data = new Set(trace.split(/\r?\n/).filter(line => /^(?:read|map|open) /.test(line))
    .map(line => line.slice(line.indexOf(' ')+1).replaceAll('\\','/').toLowerCase()))
  const installed = context.root.replaceAll('\\','/').toLowerCase() + '/content'
  const folder = request.map.slice(0,request.map.lastIndexOf('/')+1)
  for (const path of data) {
    if (path.startsWith(installed + '/maps/')) assert(path.startsWith(installed + folder), 'Read another map ' + path)
  }
  const models = [...new Set(request.players.map(p => commanders[p.faction-1]))]
  for (const id of models) {
    assert(data.has(installed + '/units/' + id + '/' + id + '_lod0.scm'), 'Missing commander model ' + id)
  }
  return { ...summary, commanders:models }
}
