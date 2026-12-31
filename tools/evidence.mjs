import { isDeepStrictEqual } from 'node:util'
import pins from '../spec/reproduction/pins.json' with { type:'json' }
import { atlas } from '../generators/map/atlas.mjs'
import { generatedField, generatedTerrain, isGenerated, syrtisPins, syrtis114Pins } from './neroxis-field.mjs'
import { readReplay, scrKeys } from './replay.mjs'
import catalog from '../spec/reference/fixtures/T01/settings.json' with { type: 'json' }

const fixes = 'AimLeadOncePerTick,TargetPointCollisionCentre,ProjectileImpactBelowZero,RefuelUndockAboveMaxHealth,ShieldRepair'
const scheduled = /^(\d+)[ \t]+([0-9a-f]{32})$/i
const published = /^(\d+)[ \t]+([0-9a-f]{16})$/i
const failure = /^(?:\s*\[[^\]]+\])*\s*\[?(?:fatal|error|exception|desync(?!-reports\b)|mismatch|timed out|setup fail(?:ed|ure))\b/i
const positive = /\b(?:errors?|desync-reports|mismatches)\s*[:=]\s*[1-9]\d*\b|\b[1-9]\d*\s+(?:errors?|desyncs?)\b|\b(?:crash|timeout)=True\b/i

function requireEvidence(ok, message) {
  if (!ok) throw new Error(message)
}

function checkRequest(request) {
  const { profile, focus, map, scenarioFile, options, seed, limit, players, requireCommands } = request
  requireEvidence(typeof profile === 'string' && profile.trim() && focus === -1, 'Expected an unfocused trial profile')
  for (const key of ['manifestSha256', 'matchSha256', 'replaySha256']) {
    requireEvidence(typeof request[key] === 'string' && /^[0-9a-f]{64}$/i.test(request[key]), 'Invalid ' + key)
  }
  requireEvidence(Number.isInteger(seed) && seed === (seed | 0), 'Invalid MatchSeed')
  requireEvidence(Number.isInteger(limit) && limit > 0 && limit <= 2147483647, 'Invalid beat limit')
  requireEvidence(typeof map === 'string' && (/^\/maps\/[\w-]+(?:\.v\d{4})?\/[\w-]+\.scmap$/.test(map) || isGenerated(map)) &&
    scenarioFile === map.slice(0, -6) + '_scenario.lua', 'Invalid map or scenario path')
  requireEvidence(requireCommands === undefined || typeof requireCommands === 'boolean', 'Invalid command requirement')
  requireEvidence(Object.keys(options).length === 33, 'Expected 33 game options')
  for (const { key, values } of catalog.options) {
    requireEvidence(Object.hasOwn(options, key) && values.includes(options[key]), 'Invalid option ' + key)
  }
  requireEvidence(Array.isArray(players) && players.length >= 2, 'Missing opposing players')
  const names = new Set()
  let previous = 0
  for (const { army, name, team, faction, personality } of players) {
    requireEvidence(Number.isSafeInteger(army) && army > previous, 'Invalid or unordered army number')
    requireEvidence(typeof name === 'string' && name.trim() && !names.has(name), 'Missing or duplicate player name')
    requireEvidence(Number.isSafeInteger(team) && team > 0, 'Invalid team')
    requireEvidence([1, 2, 3, 4].includes(faction) && catalog.ai.includes(personality), 'Invalid faction or personality')
    previous = army
    names.add(name)
  }
}

function checkRun(request, run, label) {
  requireEvidence(isDeepStrictEqual(request, run.request, true), label + ' launch identity differs')
  requireEvidence(run.status === 0 && !run.signal && !run.error && !run.timedOut, label + ' process failed')
  for (const text of [run.stdout, run.stderr]) {
    if (text === undefined) continue
    requireEvidence(typeof text === 'string', 'Invalid ' + label + ' log')
    for (const line of text.split(/\r?\n/)) {
      requireEvidence(!failure.test(line) && !positive.test(line), label + ' error or desync report')
    }
  }
}

function checkResult(request, result) {
  const { map, beats, lastBeat, players, stats } = result
  requireEvidence(result.error === '', 'Server reported an error or omitted its status')
  requireEvidence(result.stoppedBy === '', 'Stopped server run or missing stop reason')
  requireEvidence(result.ended === true, 'Unresolved server game')
  requireEvidence(map === request.map, 'Server map differs')
  requireEvidence(Number.isInteger(lastBeat) && lastBeat >= 0 && lastBeat < request.limit &&
    beats === lastBeat + 1, 'Invalid live beat range')
  requireEvidence(Array.isArray(players) && players.length === request.players.length, 'Wrong result roster size')
  requireEvidence(Array.isArray(stats) && stats.length === players.length, 'Wrong stats roster size')
  const winners = []
  const defeated = []
  const built = []
  for (const { army, name, team, faction } of request.players) {
    const row = players.find(p => p.army === army)
    requireEvidence(row?.name === name && row.team === team && row.human === false, 'Wrong result for army ' + army)
    if (row.result === 'victory 10') winners.push(team)
    else if (row.result === 'defeat -10') defeated.push(team)
    else if (row.result === 'draw 0') throw new Error('Draw at army ' + army)
    else if (!row.result) throw new Error('Unresolved result for army ' + army)
    else throw new Error('Unknown result for army ' + army)
    const stat = stats.find(s => s.name === name)
    const count = stat?.general?.built?.count
    requireEvidence(stat?.type === 'AI' && stat.faction === faction &&
      Number.isSafeInteger(count) && count >= 0, 'Invalid AI stats for army ' + army)
    built.push(count)
  }
  const winner = winners[0]
  requireEvidence(winners.length && winners.every(t => t === winner) && (winner !== 1 || winners.length === 1) &&
    defeated.some(t => t !== winner || winner === 1), 'Expected one winning side and a defeated opponent')
  requireEvidence(built.filter(n => n > 1).length >= 2, 'Two AIs must build beyond their initial spawn')
  return { beats, lastBeat, winner, built }
}

function declaredArmies(request, scenario) {
  if (isGenerated(request.map)) {
    const config = scenario.Configurations?.standard
    const {slots} = generatedField(request.map)
    const order = Array.from({length:slots},(_,i) => 'ARMY_'+(i+1))
    const armies = Object.fromEntries(order.map((name,i) => [i+1,name]))
    requireEvidence(config?.customprops?.ExtraArmies === 'ARMY_17 NEUTRAL_CIVILIAN' &&
      isDeepStrictEqual(config.teams, {1:{name:'FFA',armies}}, true), 'Generated start or civilian order differs')
    return order
  }
  const field=atlas.find(p=>request.map==='/maps/'+p.id+'.v0001/'+p.id+'.scmap')
  if (!field) return
  const teams=scenario.Configurations?.standard?.teams
  const names=teams?.[1]?.armies
  requireEvidence(names && typeof names==='object' && isDeepStrictEqual(scrKeys(teams),[1]) &&
    isDeepStrictEqual(scrKeys(names).sort((a,b)=>a-b),field.order.map((_,i)=>i+1)) &&
    field.order.every((name,i)=>names[i+1]===name),'Declared starting armies differ from Atlas')
  return field.order
}

function checkExtraArmies(request, armies) {
  const start = request.players.length
  if (!isGenerated(request.map)) {
    requireEvidence(armies.length === start, 'Recorded army count differs')
    return
  }
  requireEvidence(request.options.CivilianAlliance === 'enemy', 'Unverified generated civilian policy')
  const names = ['ARMY_17', 'NEUTRAL_CIVILIAN']
  requireEvidence(armies.length === start + names.length, 'Generated army count differs')
  for (const [i, ArmyName] of names.entries()) {
    const {id, setup, sources} = armies[start+i]
    const expected = {ArmyName, PlayerColor:1, Civilian:true, StartSpot:1, AIPersonality:'', ArmyColor:1,
      Faction:5, Team:1, Human:false, PlayerName:'civilian', Ready:false}
    requireEvidence(id === start+i && isDeepStrictEqual(sources,[]) && isDeepStrictEqual(setup,expected,true),
      'Generated civilian setup differs for ' + ArmyName)
  }
}

function checkRecording(request, recording) {
  const { container, header, stream, closure, issues, counts, reports, orders } = recording
  requireEvidence(recording.producer === 'local' && container.encoding === 'raw' && issues.length === 0 &&
    closure.profile === 'advance-eof' && closure.finalAdvance === true && closure.endGame === false, 'Invalid server replay profile')
  requireEvidence(stream.sha256 === request.replaySha256.toLowerCase() && container.sha256 === stream.sha256 &&
    container.size === stream.size && stream.size > 0, 'Replay identity differs')
  requireEvidence(header.version === catalog.revision && header.cheats === 0 &&
    (header.mods === null || !Object.keys(header.mods).length), 'Unexpected version, cheats or mods')
  requireEvidence(header.seed === request.seed && header.terrain === request.map && header.scenario.map === request.map,
    'Recorded seed or map differs')
  const options = { ...request.options, ScenarioFile: request.scenarioFile, ScfaSimFixes: fixes }
  requireEvidence(isDeepStrictEqual(header.scenario.Options, options, true), 'Recorded scenario or options differ')
  requireEvidence(isDeepStrictEqual(header.sources, [{ id: 0, name: 'server', timeoutBudget: -1 }]) &&
    isDeepStrictEqual(stream.selected, [0]), 'Unexpected command source')
  checkExtraArmies(request, header.armies)
  const labels=declaredArmies(request, header.scenario)
  for (const [i, player] of request.players.entries()) {
    const { id, setup, sources } = header.armies[i]
    const { name, army, team, faction, personality } = player
    const label=labels ? labels[army-1] : 'ARMY_'+army
    requireEvidence(label && id === i && sources.length === 0 && setup.Human === false && setup.Civilian === false &&
      !Object.hasOwn(setup, 'OwnerID') && setup.PlayerName === name && setup.ArmyName === label &&
      setup.StartSpot === army && setup.Team === team && setup.Faction === faction &&
      setup.AIPersonality === personality, 'Recorded setup or control differs at army ' + army)
  }
  const advances = counts.Advance
  requireEvidence(Number.isSafeInteger(advances) &&
    stream.delta === advances && stream.advances[1] === advances, 'Invalid Advance count or delta')
  requireEvidence(counts.VerifyChecksum === reports.length, 'Inconsistent VerifyChecksum count')
  requireEvidence(!request.requireCommands || orders.length > 0, 'Missing gameplay commands')
  return { advances, commands: orders.length }
}

function strictAdvances(advances,beats) {
  const extraAdvances = advances - beats
  requireEvidence(extraAdvances >= 0 && extraAdvances <= 98, 'Invalid Advance count or delta')
  return { extraAdvances }
}

function resultAdvances(advances,beats,recording) {
  const end = beats-1
  const { counts, reports } = recording
  requireEvidence(end > 0 && end % 50 !== 0 && advances === end, 'Expected a result boundary')
  requireEvidence(Object.keys(counts).length === 3 && counts.SetCommandSource === 1 &&
    reports.every(r=>r.priorAdvances < end), 'Unexpected command at result boundary')
  return { reports:reports.length, source:reports[0]?.source }
}

export function checkPlayback(stdout, end, players, stopped=false) {
  const lines = stdout.split(/\r?\n/).filter(s =>
    /^\s*\[headless\]\s*(?:loaded in\b|GAME-ENDED\b|beats\s*=|VERDICT\b)/i.test(s))
  const beats = end + 3
  const samples = Math.ceil(beats / 50)
  const loaded = /^\[headless\] loaded in \d+(?:\.\d+)?s: (\d+) armies, focus -1$/.exec(lines[0])
  requireEvidence(loaded?.[1] === String(players), 'Unexpected native replay load or focus')
  if (!stopped) {
    requireEvidence(lines[1] === '[headless] GAME-ENDED beat ' + end, 'Missing or incorrect native replay end')
    lines.shift()
  }
  requireEvidence(lines.length === 3, 'Missing or duplicate native replay record')
  const summary = '[headless] beats=' + beats + ' last-beat=' + (beats - 1) +
    ' game-over=True desync-reports=0 digests=' + samples
  requireEvidence(lines[1].startsWith(summary) &&
    /^ load=\d+(?:\.\d+)?s play=\d+(?:\.\d+)?s$/.test(lines[1].slice(summary.length)), 'Invalid native replay summary')
  const ended = stopped ? 'False' : 'True'
  requireEvidence(lines[2] === '[headless] VERDICT ended='+ended+' mismatches=0 crash=False', 'Invalid native replay verdict')
  return { replayBeats: beats, replaySamples: samples, replayStates: beats }
}

function rows(text, lane) {
  requireEvidence(typeof text === 'string' && text.length, 'Missing ' + lane)
  const lines = text.split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  return lines
}

function sample(line, pattern, beat, lane) {
  const match = pattern.exec(line)
  requireEvidence(match?.[1] === String(beat), 'Missing or malformed ' + lane + ' at beat ' + beat)
  return match[2].toLowerCase()
}

function validTiming(report) {
  const lag=report.priorAdvances-report.beat
  return Number.isInteger(report.priorAdvances) && lag>=0 && lag<=127 && (report.beat!==0 || lag===0)
}

function compareLane(live,reader,beats,total,step,pattern,name) {
  const source=rows(live,'live '+name)
  const target=rows(reader,'replay '+name)
  requireEvidence(source.length===Math.ceil(beats/step),'Wrong live '+name+' count')
  requireEvidence(target.length===Math.ceil(total/step),'Wrong replay '+name+' count')
  const stats={live:source.length,tail:target.length-source.length,differences:0,first:null}
  for (const [i,line] of target.entries()) {
    const beat=i*step
    const actual=sample(line,pattern,beat,'replay '+name)
    if (beat>=beats) continue
    source[i]=sample(source[i],pattern,beat,'live '+name)
    if (source[i]!==actual) {
      stats.first??=beat
      stats.differences++
    }
  }
  return {source,stats}
}

function reportCoverage(digests,reports) {
  const stats={total:reports.length,covered:0,missing:[],extra:[],duplicate:[],
    outOfOrder:[],different:[],wrongSource:[],badTiming:[]}
  const seen=new Map()
  let previous=-1
  for (const report of reports) {
    const {beat,source,digest}=report
    requireEvidence(Number.isSafeInteger(beat) && beat>=0,'Invalid report beat')
    const repeated=seen.has(beat)
    if (repeated) stats.duplicate.push(beat)
    if (beat<previous) stats.outOfOrder.push(beat)
    previous=beat
    const expected=digests[beat/50]
    if (!expected) stats.extra.push(beat)
    else if (expected!==digest) stats.different.push(beat)
    if (source!==0) stats.wrongSource.push(beat)
    if (!validTiming(report)) stats.badTiming.push(beat)
    seen.set(beat,!repeated && source===0 && validTiming(report) && digest===expected)
  }
  for (let beat=0;beat<digests.length*50;beat+=50) {
    if (!seen.has(beat)) stats.missing.push(beat)
    else if (seen.get(beat)) stats.covered++
  }
  return stats
}

function cappedRows(live,reader,recording) {
  const {request,result}=live
  checkRequest(request)
  checkRun(request,live,'Live')
  checkRun(request,reader,'Replay')
  requireEvidence(result.error==='' && result.stoppedBy==='--stop-beat' && result.map===request.map &&
    result.lastBeat===request.limit && result.beats===request.limit+1 &&
    result.players?.length===request.players.length, 'Invalid capped interval')
  const {advances}=checkRecording(request,recording)
  requireEvidence(advances>=result.lastBeat && advances<=result.lastBeat+99,'Invalid capped advances')
  return checkPlayback(reader.stdout,advances,recording.header.armies.length,true).replayStates
}

export function diagnosePlayback(live,reader,recording) {
  const beats=live.result.beats
  requireEvidence(Number.isSafeInteger(beats) && beats>0,'Invalid live interval')
  const stopped=live.result.ended===false
  const total=stopped ? cappedRows(live,reader,recording) : beats+2
  const states=compareLane(live.states,reader.states,beats,total,1,published,'state')
  const checks=compareLane(live.digests,reader.digests,beats,total,50,scheduled,'digest')
  const data={states:states.stats,checks:checks.stats,reports:reportCoverage(checks.source,recording.reports)}
  return stopped ? {stopped,...data} : data
}

function compareSamples(live, playback, reports, beats) {
  const samples = Math.ceil(beats / 50)
  let sameBeatReports = 0
  const digests = rows(live.digests, 'live digest')
  const states = rows(live.states, 'live state')
  const replayDigests = playback && rows(playback.digests, 'replay digest')
  const replayStates = playback && rows(playback.states, 'replay state')
  const total = beats + (playback ? 2 : 0)
  for (let beat = 0; beat < total; beat++) {
    if (beat % 50 === 0) {
      const i = beat / 50
      const replay = playback && sample(replayDigests[i], scheduled, beat, 'replay digest')
      if (beat < beats) {
        const digest = sample(digests[i], scheduled, beat, 'live digest')
        const report = reports[i]
        requireEvidence(report?.beat === beat && report.source === 0 && report.digest === digest && validTiming(report),
          'Missing or differing VerifyChecksum at beat ' + beat)
        if (report.priorAdvances===beat) sameBeatReports++
        requireEvidence(!playback || replay === digest, 'Replay digest differs at beat ' + beat)
      }
    }
    const replay = playback && sample(replayStates[beat], published, beat, 'replay state')
    if (beat < beats) {
      const state = sample(states[beat], published, beat, 'live state')
      requireEvidence(!playback || replay === state, 'Replay state differs at beat ' + beat)
    }
  }
  requireEvidence(digests.length === samples && reports.length === samples, 'Extra live digest or VerifyChecksum')
  requireEvidence(states.length === beats, 'Extra live state')
  if (playback) {
    requireEvidence(replayDigests.length === Math.ceil(total / 50), 'Extra replay digest')
    requireEvidence(replayStates.length === total, 'Extra replay state')
  }
  return { samples, states: beats, sameBeatReports }
}

function evaluate(request, live, recording, playback, interval = strictAdvances, readerRequest = request) {
  checkRequest(request)
  checkRun(request, live, 'Live')
  const result = checkResult(request, live.result)
  const stream = checkRecording(request, recording)
  const ending = interval(stream.advances, result.beats, recording)
  if (playback) checkRun(readerRequest, playback, 'Replay')
  const replay = playback && checkPlayback(playback.stdout, result.lastBeat,recording.header.armies.length)
  const coverage = compareSamples(live, playback, recording.reports, result.beats)
  return { ...result, ...stream, ...ending, ...coverage, ...replay }
}

export function validateLive(request, live, recording) {
  return evaluate(request, live, recording)
}

export function validateTransfer(request, live, playback, recording) {
  requireEvidence(typeof playback?.stdout === 'string', 'Missing native replay stdout')
  const sourceManifest = request.manifestSha256
  const targetManifest = playback.request?.manifestSha256
  requireEvidence(sourceManifest===pins.production && targetManifest===pins.reproduction ||
    sourceManifest===pins.reproduction && targetManifest===pins.production, 'Unexpected provider pair')
  const expected = {...request,manifestSha256:targetManifest}
  return {...evaluate(request,live,recording,playback,strictAdvances,expected),sourceManifest,targetManifest}
}

// Relocated local packages are a distinct test from the sim-24 pair.
const relayEditions = new Map([
  ['fd9aa90dd17672f08323cd62acd3b6efe7547c71ba333ef1ebe20561aa491641','sim-99'],
  ['305ab14b540f425bd291553395c1ae81d6ae7c6444d5e39865b034693fb8f6e2','sim-100']
])

export function relayPair(source) {
  requireEvidence(relayEditions.has(source),'Unknown local Relay Plain edition')
  const other = [...relayEditions.keys()].find(key=>key!==source)
  return {source:relayEditions.get(source),other,target:relayEditions.get(other)}
}

export function validateRelay(request,live,playback,recording) {
  const sourceManifest=request.manifestSha256
  const {other:targetManifest}=relayPair(sourceManifest)
  requireEvidence(request.map==='/maps/relay_plain.v0001/relay_plain.scmap' &&
    request.matchSha256==='0d2b0274e5f3fb8f2b3a1a0bf05feab144117a2c9302182b35cef29790ca3e23' &&
    request.seed===4165 && request.players?.length===2,'Unexpected Relay Plain plan')
  requireEvidence(typeof playback?.stdout==='string' &&
    playback.request?.manifestSha256===targetManifest,'Unexpected local Relay Plain peer')
  const expected={...request,manifestSha256:targetManifest}
  return {...evaluate(request,live,recording,playback,strictAdvances,expected),sourceManifest,targetManifest}
}

// T482 production and specification builds have different manifests.
export const arsenicBuilds=Object.freeze({
  production:'5fc57b9d25600a66b9797011311d20a02c4243e0e7623fb7b9297387d5037d0d',
  independent:'668dcfb31c5e87625ee74bbd40df0cc70e5e0f5391c398e3df7a574a8b43e487'
})

const playBuilds=Object.freeze({
  production:'65865841e4812e48cb51d03f9dcd047b7457e20c5be030985ce16f946e9a619b',
  independent:'d4d462bb1abbc5ad8393d2b0ec435a99a28e70e62775fd0705a85796f747d544'
})

const exchanges=Object.freeze({
  'sim-103':Object.freeze({pins:arsenicBuilds,bytes:2690731057}),
  'sim-106':Object.freeze({pins:playBuilds,bytes:2691127329}),
  'sim-107':Object.freeze({pins:Object.freeze({
    production:'07599d82a5fa55c8ade645b2243be32c5e14758b6d8e0014b772606b567469fa',
    independent:'2018112035d69d56f5f5df6f1f66972e2ebc643e2e49369cf6d38fcd0cfff9b7'
  }),bytes:2691157649}),
  'sim-108':Object.freeze({pins:Object.freeze({
    production:'5f7357e5407501a2ffa253bdb0f5be4adc63d9a4f5c036eec0d2c69fd1f26854',
    independent:'64d8ea2ab0db4dd231ad1680a49433f3f3532e33d637da60444d5fed57b85156'
  }),bytes:2692023545})
})

export function arsenicProfile(edition) {
  requireEvidence(typeof edition==='string' && Object.hasOwn(exchanges,edition),'Unknown Arsenic Ford edition')
  return exchanges[edition]
}

export function arsenicPeer(source) {
  for(const {pins} of Object.values(exchanges)) {
    if(source===pins.production)return pins.independent
    if(source===pins.independent)return pins.production
  }
  requireEvidence(false,'Unknown sim-103, sim-106, sim-107 or sim-108 Arsenic Ford installation')
}

export function checkArsenicPlan(request) {
  requireEvidence(request.map==='/maps/arsenic_ford.v0001/arsenic_ford.scmap' &&
    request.matchSha256==='daa06065414fd6aaef812d8542e5c1c14ea2728d3a676e7545393f69530a98b1' &&
    request.seed===4165 && request.players?.length===2 &&
    request.limit===28000 && request.focus===-1,'Unexpected Arsenic Ford plan')
}

export function validateArsenic(request,live,playback,recording) {
  checkArsenicPlan(request)
  const sourceManifest=request.manifestSha256
  const targetManifest=arsenicPeer(sourceManifest)
  requireEvidence(typeof playback?.stdout==='string' &&
    playback.request?.manifestSha256===targetManifest,'Unexpected Arsenic Ford peer')
  const expected={...request,manifestSha256:targetManifest}
  return {...evaluate(request,live,recording,playback,strictAdvances,expected),sourceManifest,targetManifest}
}

export function validateSyrtisTransfer(request, live, playback, recording) {
  const sourceManifest = request.manifestSha256
  const current = sourceManifest === syrtis114Pins.player || sourceManifest === syrtis114Pins.independent
  const { player, independent } = current ? syrtis114Pins : syrtisPins
  requireEvidence(current ? isGenerated(request.map) :
    request.map === generatedTerrain && (sourceManifest === player || sourceManifest === independent),
    'Unexpected Syrtis writer')
  const targetManifest = sourceManifest === player ? independent : player
  requireEvidence(typeof playback?.stdout === 'string' && playback.request?.manifestSha256 === targetManifest,
    'Unexpected Syrtis reader')
  const expected = { ...request, manifestSha256:targetManifest }
  const verdict = evaluate(request, live, recording, playback, strictAdvances, expected)
  return { ...verdict, sourceManifest, targetManifest }
}

export function validateTrial(request, live, playback, recording) {
  requireEvidence(typeof playback?.stdout === 'string', 'Missing native replay stdout')
  return evaluate(request, live, recording, playback)
}

export function verifyResultBoundary(request, live, playback, bytes, capture) {
  requireEvidence(request.profile === 'standalone-3840' && Buffer.isBuffer(bytes) &&
    capture?.bytes === bytes.length && capture.sha256 === request.replaySha256, 'Missing or stale capture receipt')
  for (const run of [live,playback]) {
    requireEvidence(typeof run?.stdout === 'string' && typeof run.stderr === 'string','Missing process logs')
  }
  const recording = readReplay(bytes,{profile:'advance-eof', expected:{size:capture.bytes,sha256:capture.sha256}})
  const {lastBeat,winner,built,advances,states,replayStates,samples,replaySamples,reports,source,sameBeatReports} =
    evaluate(request,live,recording,playback,resultAdvances)
  return {kind:'result-boundary',lastBeat,winner,built,advances,states,replayStates,
    samples,replaySamples,reports,source,sameBeatReports}
}
