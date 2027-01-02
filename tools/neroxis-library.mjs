import assert from 'node:assert/strict'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, distinct, isWithin, publish, sha256 } from './files.mjs'
import { fieldRecipe, verifyField } from './neroxis.mjs'
import { eight, fields, fourteen, plateau, sevenFields, six, sixteen, syrtis114Pins, syrtis116Pins, syrtis118Pins, syrtis120Pins, syrtis124Pins, syrtis129Pins, syrtis132Pins, ten, threeFields, twelve } from './neroxis-field.mjs'
import { customCapacity, libraryLauncher, pickerCapacity } from './neroxis-launcher.mjs'
import { base113, base114, base116, base118, base120, base124, base129, base132, neroxis112, plateauPlan, verifyPlayer } from './neroxis-player.mjs'
import { recheck } from './package.mjs'

export const libraryPin = '8e3baac83b0e64aedc9f756eeb3385799e8c90aae09f25f0180db017abb7fd30'
export const eightPin = 'be7a8711165843c8a822e04e493df16b6a8d3a3bc9ac46445242e39703b8cca1'
export const neroxis114 = syrtis114Pins.player
export const neroxis116 = syrtis116Pins.player
export const neroxis118 = syrtis118Pins.player
export const neroxis120 = syrtis120Pins.player
export const neroxis124 = syrtis124Pins.player
export const neroxis129 = syrtis129Pins.player
export const neroxis132 = syrtis132Pins.player
const needsSeparateFiles = pin => [neroxis114,neroxis116,neroxis118,neroxis120,neroxis124,neroxis129,neroxis132].includes(pin)
const source = 'tools/neroxis-library.mjs'
const additions = new Map([
  [six, { fixture:'T538', mass:72, hydro:6, markers:'28c65c3dd7380f72aed4d905c3f63594926a4023d4746baf95b17cc24d3f071e',
    description:'Six starts in three opposing pairs on a 512-unit field.' }],
  [eight, { fixture:'T547', mass:96, hydro:8, markers:'ed3b0cb1a34f07e7e7db54bf5e0505e58ca01b101d7039f981a5f8f58f9b5ad3',
    description:'Eight starts in four opposing pairs on a 512-unit field.' }],
  [ten, { fixture:'T599/10', mass:120, hydro:10, markers:'3421b5614666986085b82beb7a51efc1cd1dd03302d5b697ff5cc59609ca9cf6',
    description:'Ten starts in five opposing pairs on a 512-unit field.' }],
  [twelve, { fixture:'T599/12', mass:120, hydro:10, markers:'99007edb0036b0d2b5d708b8846ccc3104eee83f3713b6e82b5242395891dceb',
    description:'Twelve starts in six opposing pairs on a 512-unit field.' }],
  [fourteen, { fixture:'T599/14', mass:140, hydro:10, markers:'29427818951cf8babb5d829c7d228283ab390f2427e24d7cc6557fa75b42eccd',
    description:'Fourteen starts in seven opposing pairs on a 512-unit field.' }],
  [sixteen, { fixture:'T599/16', mass:160, hydro:12, markers:'cf12f262d08ed7495a3119707f1e98fdfa5791bf7a94e9edfd26a520d6501022',
    description:'Sixteen starts in eight opposing pairs on a 512-unit field.' }],
])

function entry(field) {
  const spec = additions.get(field)
  const text = readFileSync(new URL('../spec/reference/fixtures/'+spec.fixture+'/markers.tsv',import.meta.url),'utf8')
    .replaceAll('\r\n','\n')
  assert.equal(sha256(text),spec.markers)
  const markers = text.trimEnd().split('\n').slice(1).map(row => row.split('\t'))
  const points = kind => markers.filter(r => r[1] === kind).map(r => [+r[4],+r[6]])
  const starts = points('spawn').map(([x,z],i) => [i+1,x,z])
  const mass = points('mass'), hydro = points('hydro')
  const { id, title, slots } = field
  assert.deepEqual([starts.length,mass.length,hydro.length],[slots,spec.mass,spec.hydro])
  return { id, title, description:spec.description, side:512, wet:true, slots, series:'Neroxis', starts, mass, hydro }
}

export const sixEntry = () => entry(six)
export const eightEntry = () => entry(eight)

function session(input,field) {
  const parts = input.toString('utf8').split('\n}\nlocal personalities = ')
  assert.equal(parts.length,2)
  assert.equal(parts[0].split('\n').length,62 + sevenFields.indexOf(field))
  const armies = Array.from({length:field.slots},(_,i) => 'ARMY_'+(i+1))
  const terrain = field.scenarioFile.replace(/_scenario\.lua$/,'.scmap')
  const line = '    {"'+field.scenarioFile+'","'+terrain+'",{'+armies.map(s => JSON.stringify(s)).join(',')+'}},'
  return Buffer.from(parts[0]+'\n'+line+'\n}\nlocal personalities = '+parts[1])
}

export const sixSession = input => session(input,six)
export const eightSession = input => session(input,eight)

function picker(input,extra) {
  const directory = JSON.parse(input)
  assert.equal(directory.fields.length,62)
  assert.equal(directory.fields.at(-1).id,plateau.id)
  directory.fields.push(...extra.map(entry))
  distinct(directory.fields,'id')
  return Buffer.from(JSON.stringify(directory)+'\n')
}

export function libraryPlan(base) {
  const read = path => readFileSync(checkedFile(base,path))
  const original = read('manifest.json')
  assert.equal(sha256(original),neroxis112,'Expected T536')
  return extend(JSON.parse(original),new Map(),fields,read)
}

function threeFieldPlan(base,pin) {
  const { manifest, updates } = plateauPlan(base,pin)
  return extend(manifest,updates,threeFields,path => updates.get(path))
}

export const eightPlan = base => threeFieldPlan(base,base113)
export const plan114 = base => threeFieldPlan(base,base114)
export const plan116 = base => threeFieldPlan(base,base116)

export const plan118 = base => sevenFieldPlan(base,base118)
export const plan120 = base => sevenFieldPlan(base,base120)
export const plan124 = base => sevenFieldPlan(base,base124)
export const plan129 = base => sevenFieldPlan(base,base129)
export const plan132 = base => sevenFieldPlan(base,base132)

function sevenFieldPlan(base,pin) {
  const { manifest, updates } = plateauPlan(base,pin)
  for (const [path,transform] of [['Maps.xaml',pickerCapacity],['SkirmishPlan.ps1',customCapacity]]) {
    const row = manifest.files.find(r => r.path === path)
    const input = readFileSync(checkedFile(base,path))
    assert.equal(sha256(input),row.sha256)
    const value = transform(input)
    updates.set(path,value)
    Object.assign(row,{bytes:value.length,sha256:sha256(value),reference:source})
  }
  return extend(manifest,updates,sevenFields,path => updates.get(path))
}

function extend(manifest,updates,maps,read) {
  assert.deepEqual(manifest.scenarios.at(-1),plateau)
  const extra = maps.slice(1)
  for (const path of ['Play.ps1','Maps.ps1','content/field/session.lua','fields.json']) {
    const row = manifest.files.find(r => r.path === path)
    const input = read(path)
    assert.equal(sha256(input),row.sha256)
    const value = path === 'fields.json' ? picker(input,extra) :
      path.endsWith('.lua') ? extra.reduce(session,input) : libraryLauncher(input,path,maps)
    updates.set(path,value)
    Object.assign(row,{bytes:value.length,sha256:sha256(value),reference:source})
  }
  for (const field of extra) {
    const {version,files} = fieldRecipe(field.id)
    const reference = 'spec/reference/fixtures/'+additions.get(field).fixture+'/map.json'
    manifest.scenarios.push(field)
    for (const {path,bytes,sha256} of files) {
      manifest.files.push({ path:'content/maps/'+field.id+'/'+path, bytes, sha256, source:'neroxis',
        reference, revision:version })
    }
  }
  distinct(manifest.scenarios,'id')
  distinct(manifest.files,'path')
  manifest.files.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  const bytes = Buffer.from(JSON.stringify(manifest,null,2)+'\n')
  return { manifest, updates, bytes, identity:sha256(bytes) }
}

function independentFiles(root,manifest) {
  for (const path of ['manifest.json',...manifest.files.map(r => r.path)]) {
    assert.equal(lstatSync(join(root,path)).nlink,1,'Shared package file '+path)
  }
}

function verify(root,pin,expected) {
  const manifest = recheck(resolve(root),pin)
  if (needsSeparateFiles(pin)) independentFiles(root,manifest)
  assert.equal(manifest.scenarios.length,61 + expected.length)
  assert.deepEqual(manifest.scenarios.slice(61),expected)
  const maps = expected.map(({id}) => verifyField(join(root,'content','maps',id),id))
  return { manifest:pin, files:manifest.files.length, bytes:manifest.files.reduce((sum,r) => sum+r.bytes,0), maps }
}

export const verifyLibrary = root => verify(root,libraryPin,fields)
export const verifyEight = root => verify(root,eightPin,threeFields)
export const verify114 = root => verify(root,neroxis114,threeFields)
export const verify116 = root => verify(root,neroxis116,threeFields)
export const verify118 = root => verify(root,neroxis118,sevenFields)
export const verify120 = root => verify(root,neroxis120,sevenFields)
export const verify124 = root => verify(root,neroxis124,sevenFields)
export const verify129 = root => verify(root,neroxis129,sevenFields)
export const verify132 = root => verify(root,neroxis132,sevenFields)

export function installLibrary(output,base,generated) {
  verifyPlayer(base,neroxis112)
  return install(output,base,[generated],[six],libraryPlan,libraryPin,verifyLibrary)
}

export function installEight(output,base,...roots) {
  assert.equal(roots.length,threeFields.length,'Expected three generated roots')
  recheck(resolve(base),base113)
  return install(output,base,roots,threeFields,eightPlan,eightPin,verifyEight)
}

export function install114(output,base,...roots) {
  return installLibraryFields(output,base,roots,threeFields,base114,plan114,neroxis114,verify114)
}

export function install116(output,base,...roots) {
  return installLibraryFields(output,base,roots,threeFields,base116,plan116,neroxis116,verify116)
}

export function install118(output,base,...roots) {
  return installLibraryFields(output,base,roots,sevenFields,base118,plan118,neroxis118,verify118)
}

export function install120(output,base,...roots) {
  return installLibraryFields(output,base,roots,sevenFields,base120,plan120,neroxis120,verify120)
}

export function install124(output,base,...roots) {
  return installLibraryFields(output,base,roots,sevenFields,base124,plan124,neroxis124,verify124)
}

export function install129(output,base,...roots) {
  return installLibraryFields(output,base,roots,sevenFields,base129,plan129,neroxis129,verify129)
}

export function install132(output,base,...roots) {
  return installLibraryFields(output,base,roots,sevenFields,base132,plan132,neroxis132,verify132)
}

function installLibraryFields(output,base,roots,maps,input,plan,pin,check) {
  assert.equal(roots.length,maps.length,maps === threeFields ? 'Expected three generated roots' : 'Expected seven generated roots')
  const paths = [output,base,...roots]
  for (const [i,path] of paths.entries()) {
    assert(!paths.some((other,j) => i !== j && isWithin(path,other)),'Overlapping installation paths')
  }
  independentFiles(base,recheck(resolve(base),input))
  return install(output,base,roots,maps,plan,pin,check)
}

function install(output,base,roots,maps,planFor,pin,check) {
  const sources = new Map()
  for (const [i,root] of roots.entries()) {
    assert(!isWithin(output,root),'Generation inside output')
    const {id} = maps[i]
    if (needsSeparateFiles(pin)) assert(readdirSync(root).includes(id),'Unexpected generated field name '+id)
    if (maps === sevenFields) assert.deepEqual(readdirSync(root),[id],'Expected one generated field in each root')
    const folder = join(root,id)
    verifyField(folder,id)
    for (const {path} of fieldRecipe(id).files) sources.set('content/maps/'+id+'/'+path,checkedFile(folder,path))
  }
  const plan = planFor(base)
  assert.equal(plan.identity,pin,'Unexpected library profile')
  publish(output,[base,...roots],({draft,write,copy}) => {
    for (const row of plan.manifest.files) {
      const {path} = row
      if (plan.updates.has(path)) write(path,plan.updates.get(path))
      else copy(sources.get(path) ?? checkedFile(base,path),path,row)
    }
    write('manifest.json',plan.bytes)
    return check(draft)
  })
  return check(output)
}

if (import.meta.main) {
  const [mode,output,...args] = process.argv.slice(2)
  const modes = new Map([
    ['install',[2,installLibrary]], ['verify',[0,verifyLibrary]],
    ['install-eight',[4,installEight]], ['verify-eight',[0,verifyEight]],
    ['install-114',[4,install114]], ['verify-114',[0,verify114]],
    ['install-116',[4,install116]], ['verify-116',[0,verify116]],
    ['install-118',[8,install118]], ['verify-118',[0,verify118]],
    ['install-120',[8,install120]], ['verify-120',[0,verify120]],
    ['install-124',[8,install124]], ['verify-124',[0,verify124]],
    ['install-129',[8,install129]], ['verify-129',[0,verify129]],
    ['install-132',[8,install132]], ['verify-132',[0,verify132]],
  ])
  const [count,run] = modes.get(mode) ?? []
  assert(output && args.length === count && args.every(Boolean),
    'Use install <output> <T536> <T538-root>, install-eight <output> <sim-113> or install-114/116 <output> <matching sim-114/116> with <T525-root> <T538-root> <T547-root>, install-118/120/124/129/132 <output> <matching sim-118/120/124/129/132> with seven generated roots in start count order, or verify[-eight|-114|-116|-118|-120|-124|-129|-132] <library>')
  console.log(JSON.stringify(run(output,...args)))
}
