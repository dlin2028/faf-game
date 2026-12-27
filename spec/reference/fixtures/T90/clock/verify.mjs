import assert from 'node:assert/strict'
import {lstatSync, readFileSync, readdirSync} from 'node:fs'
import {join} from 'node:path'
import {inputs, sha256} from './generate.mjs'
import {checkLog} from './observe.mjs'

function inventory(root, prefix = '') {
  assert.ok(lstatSync(root).isDirectory(), 'Expected a real input directory')
  return readdirSync(root, {withFileTypes:true}).flatMap(entry => {
    const path = prefix + entry.name
    if (entry.isDirectory()) return [path + '/', ...inventory(join(root, entry.name), path + '/')]
    assert.ok(entry.isFile(), 'Unexpected input type at ' + path)
    return [path]
  })
}

async function checkInputs(project, trial) {
  const listed = inventory(trial)
  const bytes = readFileSync(join(trial, 'receipt.json'))
  const {phase, variant, kit} = JSON.parse(bytes)
  const files = await inputs(project, phase, variant, kit)
  const wanted = new Set()
  for (const path of files.keys()) {
    wanted.add(path)
    for (const m of path.matchAll(/\//g)) wanted.add(path.slice(0, m.index + 1))
  }
  assert.deepEqual(listed.sort(), [...wanted].sort(), 'Trial inventory changed')
  for (const [path, expected] of files) {
    const actual = readFileSync(join(trial, path))
    assert.ok(expected.equals(actual), 'Changed input ' + path)
  }
  return {phase, variant, kit, files:files.size, receipt:sha256(bytes)}
}

export async function verify(project, trial, log = null, {control = null, clock = null} = {}) {
  const {kit,...identity} = await checkInputs(project, trial)
  const result = {...identity,
    observations:'untested', scope:'input bytes and tagged rows only'}
  if (!log && (control || clock)) throw Error('Diagnostic flags require a log')
  if (log !== null) {
    const raw = readFileSync(log)
    const evidence = {control:control ? readFileSync(control, 'utf8') : null}
    if (identity.phase === 'clock') {
      assert.equal(clock, null, 'Clock runs need no earlier clock')
    } else {
      assert.ok(clock && clock.length === 2, 'Use --clock <clock-trial> <clock-log>')
      const prior = await checkInputs(project, clock[0])
      assert.ok(prior.phase === 'clock' && prior.variant === 'U' && prior.kit === kit, 'Need same-kit clock U')
      const timing = readFileSync(clock[1])
      result.clockInput = prior.receipt
      result.clockLog = sha256(timing)
      evidence.clock = timing.toString('utf8')
    }
    Object.assign(result, checkLog(raw.toString('utf8'), identity.phase, identity.variant, evidence), {log:sha256(raw)})
  }
  return result
}

if (import.meta.main) {
  const [project,trial,log,...args] = process.argv.slice(2)
  const usage = 'node verify.mjs <project> <trial> [<game.log> [--control <external.log>] [--clock <clock-trial> <clock.log>]]'
  assert.ok(project && trial && !log?.startsWith('--'), usage)
  const flags = {}
  while (args.length) {
    const key = args.shift()
    if (key === '--control' && args.length && !flags.control) flags.control = args.shift()
    else if (key === '--clock' && args.length >= 2 && !flags.clock) flags.clock = args.splice(0,2)
    else throw Error(usage)
  }
  console.log(JSON.stringify(await verify(project,trial,log,flags)))
}
