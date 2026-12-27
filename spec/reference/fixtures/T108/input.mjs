import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fields, duelLayout } from '../../../atlas/reproduction/common.mjs'
import { terrain } from '../../../atlas/reproduction/format.mjs'
import { save, scenario } from '../../../atlas/reproduction/lua.mjs'
import { paint } from '../../../atlas/reproduction/painting.mjs'
import { edition } from '../../../forms/editions.mjs'
import { encodeMesh } from '../../../forms/reproduction/reproduce.mjs'
import settings from '../T01/settings.json' with { type: 'json' }
import plan from './plan.json' with { type: 'json' }
import scripts from './scripts.json' with { type: 'json' }

const { base, mount } = plan
const stem = '/maps/' + base.scenario + '.v0001/' + base.scenario

function checked(data, sha256, bytes) {
  const result = Buffer.from(data)
  assert.equal(result.length, bytes)
  assert.equal(hash('sha256', result), sha256)
  return result
}

function lua(value) {
  if (typeof value !== 'object') return JSON.stringify(value)
  const entries = Object.entries(value).map(([key, field]) => {
    const index = /^\d+$/.test(key) ? key : JSON.stringify(key)
    return '[' + index + ']=' + lua(field)
  })
  return '{' + entries.join(',') + '}'
}

export function match(factions = [2,1], owners = ['1','2']) {
  const players = {}
  for (const i of [1,2]) {
    players[i] = {
      PlayerName: 'Seat' + i, Human: true, Civilian: false, OwnerID: owners[i-1], Faction: factions[i-1],
      Team: i + 1, StartSpot: i, Ready: true, PlayerColor: i, ArmyColor: i,
      MEAN: 1500, DEV: 500, PL: 1000, NG: 100, DIV: '', Country: '', Clan: '', BadMap: false
    }
  }
  const options = Object.fromEntries(settings.options.map(item => [item.key, item.default]))
  options.ScenarioFile = stem + '_scenario.lua'
  const config = { GameMods: {}, Observers: {}, GameOptions: options, PlayerOptions: players }
  return checked('MatchSeed=' + base.seed + '\nMatchConfig=' + lua(config) + '\n', base.match, 1531)
}

function models() {
  const source = edition(plan.provider).meshes.trimEnd().split('\n').map(JSON.parse)
  const design = source.find(row => row.path === mount.path)
  const original = checked(encodeMesh(design), mount.baselineSHA256, mount.baselineBytes)
  const result = {}
  for (const arm of plan.arms) {
    if (arm.files === 0) continue
    const bytes = Buffer.from(original)
    if (arm.id === 'M') {
      assert.equal(bytes[arm.offset], arm.before)
      bytes[arm.offset] = arm.after
    }
    if (arm.vertices) {
      const [first,last] = arm.vertices
      for (let j = first; j <= last; j++) {
        const offset = mount.yOffset + j * mount.stride
        bytes.writeFloatLE(original.readFloatLE(offset) + arm.addY, offset)
      }
    }
    result[arm.id] = checked(bytes, arm.sha256, mount.baselineBytes)
  }
  return result
}

export function inputs() {
  const field = structuredClone(fields.find(row => row.id === 'relay_plain'))
  duelLayout(field)
  const descriptor = scenario(field).replaceAll(field.id, base.scenario).replace('Relay Plain', 'T108 q133')
  const source = readFileSync(new URL('queue.lua', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const flag = 'local observe = false'
  assert.equal(source.split(flag).length, 2)
  return {
    stem,
    terrain: checked(Buffer.concat(terrain(field, paint(field))), base.terrain, 1102791),
    scenario: checked(descriptor, base.scenarioFile, 695),
    save: checked(save(field), base.save, 5088),
    match: match(),
    clean: checked(source, scripts.clean.sha256, scripts.clean.bytes),
    observed: checked(source.replace(flag, 'local observe = true'), scripts.observed.sha256, scripts.observed.bytes),
    models: models()
  }
}
