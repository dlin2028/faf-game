import {createHash} from 'node:crypto'
import {lstatSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {dds} from '../../../../generators/map/dds.mjs'

const reference = resolve(import.meta.dirname, '../..')
const name = 't92_probe'
const folder = '/maps/' + name + '.v0001'
const prefix = folder + '/' + name
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

// Only these two authored inputs feed Lua serialization.
function input(file, expected) {
  const text = readFileSync(join(reference, file), 'utf8').replaceAll('\r\n', '\n')
  if (sha(text) !== expected) throw Error('Changed T92 input ' + file)
  return JSON.parse(text)
}

const duel = input('scenario-duel.json', '225a7db92a9093ed7a86122ffa7a408f4b6e1b949af30082806b30e455a1c84f')
const settings = input('fixtures/T01/settings.json', '38e8d506d40acb541c4d3f4c9836abb7e478ba03a26527ce54b17ad9af5e4034')
const arms = new Map([
  ['B', ''], ['T', ''], ['P', 'P'], ['X', 'X'],
  ['D', 'D'], ['G', 'G'], ['Y', 'Y'], ['GY', 'GY'],
  ['W', 'W'], ['DW', 'DW'], ['R', 'R'], ['XDW', 'XDW'],
])

function terrain(factors) {
  const pixels = Buffer.alloc(256 * 256 * 4, Buffer.of(32, 64, 96, 255))
  if (factors.includes('P')) pixels[0]++
  const preview = dds(256, 256, pixels)
  const data = []
  function zeros(n) {
    const b = Buffer.alloc(n)
    data.push(b)
    return b
  }
  const u32 = v => zeros(4).writeUInt32LE(v)
  const f32 = v => zeros(4).writeFloatLE(v)
  for (const v of [0x1a70614d, 2, 0xbeeffeed, 2]) u32(v)
  f32(256)
  f32(256)
  zeros(6)
  u32(preview.length)
  data.push(preview)
  u32(60)
  u32(256)
  u32(256)
  f32(1 / 128)
  const heights = zeros(257 * 257 * 2)
  heights.fill(Buffer.of(0, 8))
  const center = factors.includes('D') ? [128, 32] : factors.includes('G') ? [48, 128] : null
  if (center) {
    const [cx, cz] = center
    for (let z = cz - 6; z <= cz + 6; z++) {
      for (let x = cx - 6; x <= cx + 6; x++) {
        const distance = Math.max(3, Math.abs(x - cx), Math.abs(z - cz))
        heights.writeUInt16LE(1792 + (distance - 3) * 64, 2 * (257 * z + x))
      }
    }
  }
  // T06 zero-count headless records. Keep the plane levels even when disabled.
  zeros(8 + 23 * 4)
  zeros(1)[0] = Number(factors.includes('W'))
  for (const level of [15, 8, 5]) f32(level)
  zeros(20 * 4 + 2 + 4 * 4 + 4 * 9 + 4)
  zeros(28 + 19 * 5 + 12 + 4 + 12 + 12)
  zeros(3 * 128 ** 2)
  zeros(256 ** 2).fill(1)
  zeros(64 + 2 + 4 + 3 + 16 + 1 + 4 + 80 + 4 + 4)
  return Buffer.concat(data)
}

function lua(value) {
  if (Array.isArray(value)) return '{' + value.map(lua).join(',') + '}'
  if (typeof value !== 'object') return JSON.stringify(value)
  return '{' + Object.entries(value).map(([k, v]) => k + '=' + lua(v)).join(',') + '}'
}

function match() {
  const GameOptions = Object.fromEntries(settings.options.map(o => [o.key, o.default]))
  GameOptions.ScenarioFile = prefix + '_scenario.lua'
  const PlayerOptions = [1, 2].map(i => ({
    PlayerName: 'Test' + i, Human: false, Civilian: false,
    AIPersonality: i === 1 ? 'easy' : 'adaptive', Faction: i, Team: i + 1,
    StartSpot: i, Ready: true, PlayerColor: i, ArmyColor: i,
    MEAN: 1500, DEV: 500, PL: 1000, NG: 100, DIV: '', Country: '', Clan: '', BadMap: false,
  }))
  const config = {GameMods: {}, Observers: {}, GameOptions, PlayerOptions}
  return 'MatchSeed=9821\nMatchConfig=' + lua(config) + '\n'
}

const armies = duel.starts.map(row => row[0])
const scenario = 'version=3\nScenarioInfo=' + lua({
  name: 'T92 Probe', description: 'Independent initialization test', preview: '',
  map_version: 1, type: 'skirmish', starts: true, size: duel.cells,
  map: prefix + '.scmap', save: prefix + '_save.lua', script: prefix + '_script.lua',
  reclaim: [0, 0], norushradius: duel.noRushRadius,
  Configurations: {standard: {teams: [{name: 'FFA', armies}], customprops: {}}},
}) + '\n'

const script = `local setup = import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
function OnStart(self)
end
`

function save(factors) {
  function marker([id, x, y, z], type, size) {
    if (id === 'ARMY_1' && factors.includes('X')) x = 52
    if (id === 'ARMY_1' && factors.includes('Y')) y = 14
    if (id === 'Mass 00' && factors.includes('R')) x = 42.5
    const resource = size ? ',resource=BOOLEAN(true),size=FLOAT(' + size + '),amount=FLOAT(100)' : ''
    return `["${id}"]={type=STRING("${type}"),position=VECTOR3(${x},${y},${z}),orientation=VECTOR3(0,0,0)${resource}}`
  }
  const markers = [
    ...duel.starts.map(row => marker(row, 'Blank Marker')),
    ...duel.mass.map(row => marker(row, 'Mass', 1)),
    ...duel.hydrocarbon.map(row => marker(row, 'Hydrocarbon', 3)),
  ]
  const army = `{personality="",plans="",color=0,faction=0,Economy={mass=0,energy=0},Alliances={},
Units=GROUP{orders="",platoon="",Units={INITIAL=GROUP{orders="",platoon="",Units={}}}},
PlatoonBuilders={next_platoon_builder_id="0",Builders={}}}`
  return `Scenario={
MasterChain={_MASTERCHAIN_={Markers={
${markers.join(',\n')}
}}},
Armies={${armies.map(id => id + '=' + army).join(',\n')}},
Areas={},Chains={},Props={},Orders={},Platoons={},
next_area_id="1",next_queue_id="1",next_platoon_id="1",next_army_id="3",next_group_id="0",next_unit_id="0"}
`
}

export function build(arm) {
  if (!arms.has(arm)) throw Error('Unknown T92 arm')
  const factors = arms.get(arm)
  return new Map([
    ['match.lua', Buffer.from(match())],
    ['mount' + prefix + '.scmap', terrain(factors)],
    ['mount' + prefix + '_save.lua', Buffer.from(save(factors))],
    ['mount' + prefix + '_scenario.lua', Buffer.from(scenario)],
    ['mount' + prefix + '_script.lua', Buffer.from(script)],
  ])
}

export function stage(arm, tag, home = process.cwd()) {
  if (typeof tag !== 'string' || !/^[a-z][a-z0-9]{2,31}$/.test(tag) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(tag)) throw Error('Invalid attempt tag')
  const inputs = build(arm)
  const parent = join(home, 'staged')
  for (const dir of [resolve(home, '..'), home, parent]) {
    if (dir === parent) {
      try { mkdirSync(dir) } catch (e) { if (e.code !== 'EEXIST') throw e }
    }
    const stat = lstatSync(dir)
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw Error('Unsafe staging directory')
  }
  const root = join(parent, tag)
  mkdirSync(root)
  mkdirSync(join(root, 'mount', folder), {recursive: true})
  const files = []
  for (const [file, bytes] of inputs) {
    writeFileSync(join(root, file), bytes, {flag: 'wx'})
    files.push({file, size: bytes.length, sha256: sha(bytes)})
  }
  const receipt = {protocol: 'T92', arm, scenario: prefix + '_scenario.lua', files}
  writeFileSync(join(root, 'manifest.json'), JSON.stringify(receipt, null, 2) + '\n', {flag: 'wx'})
  return root
}

if (import.meta.main) {
  if (process.argv.length !== 4) throw Error('Usage: node stage.mjs ARM NEWTAG')
  console.log(stage(process.argv[2], process.argv[3]))
}
