import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

// T06 field and Lua encodings, narrowed to T113 trial 40.
export const stem = 'mount/maps/actor_lab.v0001/actor_lab'
export const scenarioSeed = 9821
const podMatches = new Map([
  [9822,'e2da38de1c2ce66b266b10cfa5124bfb7276f17b32c332a43af5b90e9ca8a179'],
  [9823,'0b536a6c882567590d9a3c8c12c81f0d4c57500f4350972a95062c00a37d4a34'],
  [9824,'10eb1a0f158ce183a66e4a8aa4ac979dc7c25ffe2f3846dfa29b0acb8a284c2f'],
])

export function matchSeed(id='') {
  if (!id.startsWith('pods-589-')) return scenarioSeed
  const match=/^pods-589-xeb0104-(982[2-4])-[ap]$/.exec(id)
  assert(match,'Unregistered station pod match')
  return Number(match[1])
}

export const fieldPins = {
  flat: 'c24808dd66bcfa4acd2e995470c341a4b8bb09722afc1bd3c97f2d40f2be2441',
  slope: '1cdab3cce4509fb75dd2888428b48f306d3c3a9c05973904c4535e9e46459ef0',
  beach: '73e25e948ce8befc74c45b2fb0c12bb74745f5a930c12d46c76825fd7214d769',
}

function encode(value) {
  if (typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '{' + value.map(encode).join(',') + '}'
  return '{' + Object.entries(value).map(([k,v]) => {
    const key = /^\d+$/.test(k) ? k : JSON.stringify(k)
    return '[' + key + ']=' + encode(v)
  }).join(',') + '}'
}

export function terrain(variant) {
  assert(Object.hasOwn(fieldPins, variant), 'Unknown Actor Lab field')
  const size = 256
  const data = Buffer.alloc(247432)
  let offset = 0
  const u32 = n => { offset = data.writeUInt32LE(n, offset) }
  const f32 = x => { offset = data.writeFloatLE(x, offset) }
  u32(0x1a70614d)
  u32(2)
  u32(0xbeeffeed)
  u32(2)
  f32(size)
  f32(size)
  offset += 10
  u32(60)
  u32(size)
  u32(size)
  f32(1 / 128)
  assert.equal(offset, 50)
  for (let z = 0; z <= size; z++) {
    for (let x = 0; x <= size; x++) {
      const lift = variant === 'slope' ? Math.max(0, Math.min(48, x - 48, 208 - x)) / 8 : 0
      const height = variant === 'beach' ? 16 - Math.max(0,Math.min(48,z-128))/4 :
        z >= 144 ? 4 : 16 + lift
      offset = data.writeUInt16LE(height * 128, offset)
    }
  }
  offset += 100
  data[offset++] = 1
  f32(12)
  f32(8)
  f32(5)
  offset += 20 * 4 + 2 + 4 * 4 + 4 * 9 + 4
  offset += 28 + 19 * 5 + 12 + 4 + 12 + 12
  offset += 3 * (size / 2) ** 2
  data.fill(1, offset, offset + size ** 2)
  offset += size ** 2
  assert.equal(offset + 64 + 2 + 4 + 3 + 16 + 1 + 4 + 80 + 4 + 4, data.length)
  assert.equal(hash('sha256',data), fieldPins[variant])
  return data
}

function render(repo, seed) {
  const reference = join(repo, 'spec/reference/fixtures')
  const settings = JSON.parse(readFileSync(join(reference, 'T01/settings.json'), 'utf8'))
  assert.equal(settings.revision, 3840)
  const defaults = Object.fromEntries(settings.options.map(v => [v.key, v.default]))
  const prefix = stem.slice(5)
  const armies = ['ARMY_1','ARMY_2']
  const players = {}
  const markers = []
  const records = []
  for (const [k,id] of armies.entries()) {
    const i = k + 1
    players[i] = {
      PlayerName:'Seat'+i, Human:true, Civilian:false, OwnerID:'0', Faction:[3,1][k],
      Team:i+1, StartSpot:i, Ready:true, PlayerColor:i, ArmyColor:i,
      MEAN:1500, DEV:500, PL:1000, NG:100, DIV:'', Country:'', Clan:'', BadMap:false,
    }
    markers.push(id + '={type=STRING("Blank Marker"),position=VECTOR3(' + [32,224][k] +
      ',16,32),orientation=VECTOR3(0,0,0)}')
    records.push(id + '={personality="",plans="",color=0,faction=0,Economy={mass=0,energy=0},' +
      'Alliances={},Units=GROUP{orders="",platoon="",Units={INITIAL=GROUP{orders="",platoon="",Units={}}}},' +
      'PlatoonBuilders={next_platoon_builder_id="0",Builders={}}}')
  }
  const match = {
    GameMods:{}, Observers:{},
    GameOptions:{...defaults, Victory:'sandbox', ScenarioFile:prefix+'_scenario.lua'},
    PlayerOptions:players,
  }
  const scenario = {
    name:'Actor Lab', description:'Unit tests', preview:'', map_version:1, type:'skirmish',
    starts:true, size:[256,256], map:prefix+'.scmap', save:prefix+'_save.lua', script:prefix+'_script.lua',
    reclaim:[0,0], norushradius:36, Configurations:{standard:{teams:[{name:'FFA',armies}],customprops:{}}},
  }
  return {
    'match.lua': 'MatchSeed='+seed+'\nMatchConfig='+encode(match)+'\n',
    [stem+'_scenario.lua']: 'version=3\nScenarioInfo='+encode(scenario)+'\n',
    [stem+'_save.lua']: 'Scenario={MasterChain={_MASTERCHAIN_={Markers={'+markers.join(',')+
      '}}},Armies={'+records.join(',')+'},Areas={},Chains={},Props={},Orders={},Platoons={},'+
      'next_area_id="1",next_queue_id="1",next_army_id="3",next_group_id="0",next_unit_id="0"}',
  }
}

export function actorLab(repo, variant, id) {
  const seed = matchSeed(id)
  if (seed !== scenarioSeed) assert.equal(variant, 'flat')
  const trials = readFileSync(join(repo,'spec/reference/fixtures/T113/inputs.tsv'),'utf8')
    .trimEnd().split(/\r?\n/).map(line => line.split('\t'))
  const row = trials.find(r => r[0] === '40-urs0201-air-auto-34')
  assert(row)
  const trial = Object.fromEntries(trials[0].map((k,i) => [k,row[i]]))
  assert.equal(fieldPins.flat, trial.field)
  const data = {...render(repo,seed), [stem+'.scmap']:terrain(variant)}
  const files = {
    'match.lua':podMatches.get(seed) ?? trial.match, [stem+'.scmap']:fieldPins[variant],
    [stem+'_scenario.lua']:trial.scenario, [stem+'_save.lua']:trial.save,
  }
  for (const [name, digest] of Object.entries(files)) assert.equal(hash('sha256',data[name]), digest, name)
  return {trial:trial.trial, data, files}
}

export function writeLab(repo, dir, variant, id) {
  const lab = actorLab(repo, variant, id)
  mkdirSync(join(dir, 'mount/maps/actor_lab.v0001'), {recursive:true})
  for (const [name,bytes] of Object.entries(lab.data)) writeFileSync(join(dir,name),bytes,{flag:'wx'})
  return lab.files
}

if (import.meta.main) {
  const [out, variant='flat', repo=resolve(import.meta.dirname,'../..')] = process.argv.slice(2)
  assert(out,'node actor-lab.mjs NEW_DIR [flat|slope|beach] [REPO_ROOT]')
  const dir = resolve(out)
  actorLab(resolve(repo),variant)
  mkdirSync(dir)
  console.log(JSON.stringify(writeLab(resolve(repo),dir,variant)))
}
