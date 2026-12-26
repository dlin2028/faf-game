import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { mkdirSync, mkdtempDisposableSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import * as desktop from './desktop.mjs'

const revision = 'reproduction-sim-24-duel-1'
const modulePath = 'content/field/session.lua'
const command = "LUA import('/field/session.lua').Start()"
const fields = desktop.table('atlas/fields.tsv',
  '15a938195f598a1912784db25dbc0ead9542b696bb4c5a7ca92c9ede4b1c0876')
const { ai, options } = JSON.parse(desktop.pinned('reference/fixtures/T01/settings.json',
  '38e8d506d40acb541c4d3f4c9836abb7e478ba03a26527ce54b17ad9af5e4034'))
const editable = new Set([
  'Share', 'UnitCap', 'ShareUnitCap', 'FogOfWar', 'Victory', 'GameSpeed', 'CivilianAlliance',
  'RevealCivilians', 'PrebuiltUnits', 'NoRushOption', 'Score', 'ManualUnitShare', 'FafInstantAssist',
  'TeamLock', 'TeamShareOverflow', 'CheatMult', 'BuildMult', 'TMLRandom', 'LandExpansionsAllowed',
  'NavalExpansionsAllowed', 'OmniCheat',
])
const roles = ['human', ...ai]
const pair = n => String(n).padStart(2, '0')

function seatCodes(roster, slots) {
  const seats = roster.split(',')
  assert.equal(seats.length, slots, 'Wrong number of slots')
  const bots = []
  let player
  const codes = seats.map(seat => {
    if (seat === '-') return '0000'
    const parts = seat.split(':')
    const [name, faction, team] = parts
    const role = roles.indexOf(name) + 1
    assert(parts.length === 3 && role && /^[1-4]$/.test(faction) && /^[1-9]$/.test(team), 'Invalid seat')
    if (role === 1) {
      assert(!player, 'Multiple human players')
      player = team
    } else bots.push(team)
    return pair(role) + faction + team
  })
  assert(player && bots.some(t => t === '1' || t !== player), 'Expected one human and an opponent')
  return codes.join('')
}

function optionCodes(rules) {
  const indexes = new Map()
  if (rules !== undefined) {
    for (const item of rules.split(',')) {
      const parts = item.split('=')
      const [key, value] = parts
      assert(parts.length === 2 && editable.has(key) && !indexes.has(key), 'Invalid or repeated rule')
      const index = options.find(o => o.key === key).values.indexOf(value)
      assert(index >= 0, 'Invalid rule value')
      indexes.set(key, index + 1)
    }
  }
  return options.map(o => pair(indexes.get(o.key) ?? o.index)).join('')
}

export function encode(...values) {
  assert(values.length >= 2 && values.length <= 4 && values.every(v => typeof v === 'string'),
    'Expected field, roster and optional seed and rules')
  const [id, roster, seed, rules] = values
  const field = fields.find(f => f.id === id)
  assert(field, 'Unknown field')
  assert(seed === undefined || (/^[1-9][0-9]{0,7}$/.test(seed) && Number(seed) <= 16777215), 'Invalid seed')
  return 's1' + pair(field.index) + (seed ?? '').padStart(8, '0') +
    seatCodes(roster, Number(field.slots)) + optionCodes(rules)
}

const list = values => '{' + values.map(value => JSON.stringify(value)).join(', ') + '}'

function sessionTables() {
  const maps = fields.map(({ index, scenario, order }) => {
    const terrain = scenario.replace(/_scenario\.lua$/, '.scmap')
    const armies = order.split(',').map(n => 'ARMY_' + n)
    return '    {code = "' + pair(index) + '", path = "' + scenario +
      '", map = "' + terrain + '", armies = ' + list(armies) + '},'
  })
  const rules = options.map(({ key, index, values }) =>
    '    {key = "' + key + '", initial = ' + index + ', editable = ' + editable.has(key) +
    ', values = ' + list(values) + '},')
  return [
    'local fields = {', ...maps, '}',
    'local personalities = ' + list(['', ...ai]),
    'local options = {', ...rules, '}', '',
  ].join('\n')
}

export const sessionLua = sessionTables() + `
function Start()
    local args = GetCommandLineArg('/fieldsetup', 1)
    assert(type(args) == 'table' and table.getn(args) == 1, 'Expected one field setup')
    local code = args[1]
    assert(type(code) == 'string' and string.find(code, '^s1[0-9]+$'), 'Invalid setup grammar')
    local fieldCode = string.sub(code, 3, 4)
    local field
    for i = 1, table.getn(fields) do
        if fields[i].code == fieldCode then
            field = fields[i]
            break
        end
    end
    assert(field, 'Unknown field')
    local slots = table.getn(field.armies)
    assert(string.len(code) == 12 + 4 * slots + 2 * table.getn(options), 'Invalid setup length')
    local seed = tonumber(string.sub(code, 5, 12))
    assert(seed <= 16777215, 'Invalid seed')

    local scenario = import(field.path).ScenarioInfo
    assert(scenario.map == field.map, 'Wrong terrain')
    local armies = scenario.Configurations.standard.teams[1].armies
    assert(table.getn(armies) == slots, 'Wrong capacity')
    local player
    local bots = {}
    local pos = 13
    for slot = 1, slots do
        assert(armies[slot] == field.armies[slot], 'Wrong army order')
        local role = tonumber(string.sub(code, pos, pos + 1))
        local faction = tonumber(string.sub(code, pos + 2, pos + 2))
        local team = tonumber(string.sub(code, pos + 3, pos + 3))
        pos = pos + 4
        if role == 0 then
            assert(faction == 0 and team == 0, 'Invalid closed seat')
        else
            assert(role <= table.getn(personalities) and faction >= 1 and faction <= 4 and team >= 1, 'Invalid seat')
            local seat = {
                ArmyName = armies[slot], StartSpot = slot, PlayerColor = slot, ArmyColor = slot,
                PlayerName = role == 1 and 'West' or 'CPU' .. slot,
                Human = role == 1, AIPersonality = personalities[role],
                Team = team, Faction = faction, Ready = true, Civilian = false,
            }
            if role == 1 then
                assert(not player, 'Multiple human players')
                player = seat
            else
                bots[table.getn(bots) + 1] = seat
            end
        end
    end
    assert(player, 'Missing human player')
    local teamInfo = {player}
    local opposed = false
    for i = 1, table.getn(bots) do
        local bot = bots[i]
        teamInfo[i + 1] = bot
        if bot.Team == 1 or not (bot.Team == player.Team) then
            opposed = true
        end
    end
    assert(opposed, 'Missing opponent')

    local choices = {ScenarioFile = field.path}
    for i = 1, table.getn(options) do
        local option = options[i]
        local index = tonumber(string.sub(code, pos, pos + 1))
        pos = pos + 2
        assert(index >= 1 and index <= table.getn(option.values), 'Invalid option')
        assert(option.editable or index == option.initial, 'Locked option')
        choices[option.key] = option.values[index]
    end
    scenario.Options = choices
    local request = {
        scenarioInfo = scenario, teamInfo = teamInfo, scenarioMods = {},
        playerName = 'West', createReplay = true,
    }
    if seed > 0 then
        request.RandomSeed = seed
    end
    LaunchSinglePlayerSession(request)
end
`

export function duelManifest(base) {
  const module = {
    path: modulePath, bytes: Buffer.byteLength(sessionLua), sha256: hash('sha256', sessionLua),
    source: 'reproduction', reference: 'spec/reproduction/duel.md', revision,
  }
  const files = [...base.files, module].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  return { ...base, revision, files }
}

export function install(base, generated, bin, packages, output) {
  const sources = [generated, bin, packages].map(name => desktop.physical(name))
  const target = desktop.physical(output, 'new')
  desktop.separate(dirname(import.meta.dirname), ...sources, target)
  using temp = mkdtempDisposableSync(join(dirname(target), '.duel-'))
  const staged = join(temp.path, 'tree')
  desktop.install(base, ...sources, staged)
  const manifest = duelManifest(base)
  mkdirSync(join(staged, 'content/field'))
  writeFileSync(join(staged, modulePath), sessionLua, { flag: 'wx' })
  const file = desktop.physical(join(staged, 'manifest.json'), 'file')
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n')
  const result = desktop.verify(manifest, staged, false)
  assert.equal(desktop.physical(output, 'new'), target, 'Destination changed')
  renameSync(staged, target)
  return result
}

export function launchPlan(manifest, mode, tree, session, ...values) {
  if (mode === 'watch' || mode === 'inspect') {
    return desktop.launchPlan(manifest, mode, tree, session, ...values)
  }
  const control = mode === 'control'
  assert(mode === 'play' || control, 'Unknown duel command')
  if (control) assert.equal(values.length, 0, 'The control has no options')
  const code = control ? encode('relay_plain', 'human:1:1,rush:1:1', '173') : encode(...values)
  const plan = desktop.launchPlan(manifest, mode, tree, session, ...(control ? ['finish'] : []))
  const start = plan.args.indexOf('/map')
  assert(start >= 0 && plan.args[start + 2] === '/faction' && plan.args[start + 4] === '/seed',
    'Unexpected desktop arguments')
  plan.args.splice(start, 6, '/con', command, '/fieldsetup', code)
  return plan
}

function main(mode, ...args) {
  const base = desktop.catalog()
  if (mode === 'install') {
    assert.equal(args.length, 4, 'Expected generated, engine, FAF and new installation folders')
    return install(base, ...args)
  }
  const manifest = duelManifest(base)
  if (mode === 'check') {
    assert.equal(args.length, 1, 'Expected the installed folder')
    return desktop.verify(manifest, args[0])
  }
  return desktop.launch(manifest, launchPlan(manifest, mode, ...args))
}

if (import.meta.main) {
  try {
    process.stdout.write(JSON.stringify(main(...process.argv.slice(2)), null, 2) + '\n')
  } catch (error) {
    console.error(error.message)
    process.exitCode ||= 1
  }
}
