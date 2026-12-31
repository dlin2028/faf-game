import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, fileMatches, freshDirectory, hashFile, sha256 } from './files.mjs'
import { runHeadlessReader, runHeadlessWriter, stage } from './headless-match.mjs'
import { matchPlan } from './match.mjs'
import { generatedPlan } from './neroxis-ai.mjs'
import { generatedName, six, eight } from './neroxis-field.mjs'
import { libraryPin, verifyLibrary, eightPin, verifyEight, neroxis114, verify114, neroxis116, verify116 } from './neroxis-library.mjs'
import { neroxis112, verifyPlayer } from './neroxis-player.mjs'
import { inputList, mountFile } from './runtime.mjs'
import { notices } from './trial.mjs'

const teamSeats = [[1,2,'rushcheat'],[3,3,'easy'],[2,2,'adaptivecheat'],[4,3,'medium']]
const sixSeats = [...teamSeats,[4,2,'techcheat'],[1,3,'turtle']]
const eightSeats = [...sixSeats,[3,2,'turtlecheat'],[2,3,'tech']]
const games = {
  seven: {
    roster: eightSeats.slice(0,7), field:eight.id,
    bytes: 3078, digest: '9d6d0b8aec78bdc771d7234168f78258e2dc63c27d25827bc28b929b66fe73ec'
  },
  eight: {
    roster: eightSeats, field:eight.id,
    bytes: 3361, digest: '7027b5dc6910e48ec9031bec8dbaf4358ea543022255eed16e4669a463ee897d'
  },
  sixseed: {
    roster: sixSeats, seed:4166, field:six.id,
    bytes: 2788, digest: '5f10c77703fd40166ddc146de0e9c96ff178d739e21462ec6fc16da54f7c0087'
  },
  five: {
    roster: [[1,2,'turtlecheat'],[3,3,'tech'],[2,2,'adaptive'],[4,3,'random'],[3,2,'rush']],
    field:six.id, options:{ Share:'FullShare' },
    bytes: 2489, digest: '0e447705204080a6e7a209061c4edd7259fe7cf0eb48b93c590fd160ff4fe0ce'
  },
  open: {
    roster: [[4,2,'randomcheat'],[1,3,'turtle']],
    field:six.id, options:{ PrebuiltUnits:'On', UnitCap:'250', FogOfWar:'none' },
    bytes: 1636, digest: 'a845ca5e9ca0120b312172f806fea3b1187ce75136adeb4fab8d2bce7bf54dff'
  },
  six: {
    roster: sixSeats, field:six.id,
    bytes: 2788, digest: 'b5955ba7d83b00f6c6c7dc28708cfddc820e68adf8faa2c4ad205ba3d8aaf5b6'
  },
  rematch: {
    roster: teamSeats, seed:4166,
    bytes: 2215, digest: 'dd674359944a779c77690fe2e797c694df1600cdeb246783355abb4f6305c785'
  },
  teams: {
    roster: teamSeats,
    bytes: 2215, digest: 'c19f1ae1911cfb1a7bfb31d714286a8c0e75ce1b8ca0a090aab34300324ed3a0'
  },
  ffa: {
    roster: [[4,2,'rushcheat'],[2,3,'easy'],[3,4,'medium']],
    bytes: 1923, digest: '581281bab9cc037aa59f7da8d291a7906974c8879f487f257e405664fb42dc81'
  },
}

export function rosterPlan(manifest, variant) {
  if (variant === 'default' || variant === 'norush') return generatedPlan(manifest,variant)
  assert(Object.hasOwn(games,variant), 'Unknown Neroxis roster')
  const { roster, bytes, digest, seed=4165, field:scenario=generatedName, options={} } = games[variant]
  const players = roster.map(([faction,team,personality]) => ({faction,team,personality}))
  const [plan] = matchPlan([{scenario,seed,limit:28000,players,options}],manifest.scenarios)
  assert.equal(plan.match.length,bytes)
  assert.equal(plan.request.matchSha256,digest)
  return plan
}

function snapshot(writer) {
  const {live,stream} = writer
  const {lastBeat,ended,stoppedBy,players,stats} = live.result
  return {
    lastBeat, ended, stoppedBy, players,
    built:players.map(p => stats.find(row => row.name === p.name)?.general?.built?.count),
    warnings:notices(live.game), states:sha256(live.states), checks:sha256(live.digests),
    armies:stream.header.armies.length, advances:stream.counts.Advance,
    commands:stream.orders.length, reports:stream.reports.length,
    lastReport:stream.reports.at(-1)?.beat,
    header:sha256(readFileSync(writer.replay).subarray(0,stream.stream.header)),
  }
}

export async function runRoster(root,dir,variant,review=false) {
  const data = readFileSync(checkedFile(root,'manifest.json'))
  const manifestSha256 = sha256(data)
  const verify = manifestSha256 === neroxis116 ? () => verify116(root)
    : manifestSha256 === neroxis114 ? () => verify114(root)
    : manifestSha256 === eightPin ? () => verifyEight(root)
    : manifestSha256 === libraryPin ? () => verifyLibrary(root) : () => verifyPlayer(root,neroxis112)
  verify()
  const manifest = JSON.parse(data)
  assert(readFileSync(checkedFile(root,'init.lua')).equals(mountFile()))
  const packages = inputList().filter(row => row.source === 'faf').map(row => row.path)
  const plan = rosterPlan(manifest,variant)
  if (!review) freshDirectory(dir,[root])
  const toolDir = review ? join(dir,'tools') : stage(dir)
  const kit = { root, toolDir, manifest, manifestSha256, packages, review }
  const row = {variant}
  let writer
  try {
    writer = runHeadlessWriter(kit,dir,plan,row)
    row.identity = writer.identity
    row.observed = snapshot(writer)
    console.log('Writer',variant,row.observed.lastBeat,row.observed.built,row.observed.reports,
      'reports through',row.observed.lastReport)
    await runHeadlessReader(kit,dir,writer,row)
    row.trace = Object.fromEntries(['state.txt','checks.txt','sync.bin','lanes.csv','blueprint.txt']
      .map(file => [file,hashFile(checkedFile(join(dir,'reader'),file))]))
    console.log('Reader',variant,row.verified.replayStates,row.verified.replaySamples)
    return row
  } catch (error) {
    row.passed = false
    row.failure = error.message
    throw error
  } finally {
    if (!review) writeFileSync(join(dir,'run.json'),JSON.stringify(row,null,2)+'\n',{flag:'wx'})
    if (writer) fileMatches(writer.replay,writer.pin)
    verify()
  }
}

if (import.meta.main) {
  const [root,dir,variant,mode,...extra] = process.argv.slice(2)
  assert(root && dir && variant && !extra.length && (!mode || mode==='--review'),
    'Use <Neroxis installation> <run directory> <default|norush|' + Object.keys(games).join('|') + '> [--review]')
  await runRoster(resolve(root),resolve(dir),variant,mode==='--review')
}
