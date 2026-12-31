import assert from 'node:assert/strict'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, distinct, isWithin, publish, sha256 } from './files.mjs'
import { fieldRecipe, verifyField } from './neroxis.mjs'
import { eight, fields, plateau, six, syrtis114Pins, syrtis116Pins, threeFields } from './neroxis-field.mjs'
import { libraryLauncher } from './neroxis-launcher.mjs'
import { base113, base114, base116, neroxis112, plateauPlan, verifyPlayer } from './neroxis-player.mjs'
import { recheck } from './package.mjs'

export const libraryPin = '8e3baac83b0e64aedc9f756eeb3385799e8c90aae09f25f0180db017abb7fd30'
export const eightPin = 'be7a8711165843c8a822e04e493df16b6a8d3a3bc9ac46445242e39703b8cca1'
export const neroxis114 = syrtis114Pins.player
export const neroxis116 = syrtis116Pins.player
const source = 'tools/neroxis-library.mjs'
const additions = new Map([
  [six, { fixture:'T538', markers:'28c65c3dd7380f72aed4d905c3f63594926a4023d4746baf95b17cc24d3f071e',
    description:'Six starts in three opposing pairs on a 512-unit field.' }],
  [eight, { fixture:'T547', markers:'ed3b0cb1a34f07e7e7db54bf5e0505e58ca01b101d7039f981a5f8f58f9b5ad3',
    description:'Eight starts in four opposing pairs on a 512-unit field.' }],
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
  assert.deepEqual([starts.length,mass.length,hydro.length],[slots,12*slots,slots])
  return { id, title, description:spec.description, side:512, wet:true, slots, series:'Neroxis', starts, mass, hydro }
}

export const sixEntry = () => entry(six)
export const eightEntry = () => entry(eight)

function session(input,field) {
  const parts = input.toString('utf8').split('\n}\nlocal personalities = ')
  assert.equal(parts.length,2)
  assert.equal(parts[0].split('\n').length,62 + threeFields.indexOf(field))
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
  if (pin === neroxis114 || pin === neroxis116) independentFiles(root,manifest)
  assert.equal(manifest.scenarios.length,61 + expected.length)
  assert.deepEqual(manifest.scenarios.slice(61),expected)
  const maps = expected.map(({id}) => verifyField(join(root,'content','maps',id),id))
  return { manifest:pin, files:manifest.files.length, bytes:manifest.files.reduce((sum,r) => sum+r.bytes,0), maps }
}

export const verifyLibrary = root => verify(root,libraryPin,fields)
export const verifyEight = root => verify(root,eightPin,threeFields)
export const verify114 = root => verify(root,neroxis114,threeFields)
export const verify116 = root => verify(root,neroxis116,threeFields)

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
  return installThree(output,base,roots,base114,plan114,neroxis114,verify114)
}

export function install116(output,base,...roots) {
  return installThree(output,base,roots,base116,plan116,neroxis116,verify116)
}

function installThree(output,base,roots,input,plan,pin,check) {
  assert.equal(roots.length,threeFields.length,'Expected three generated roots')
  const paths = [output,base,...roots]
  for (const [i,path] of paths.entries()) {
    assert(!paths.some((other,j) => i !== j && isWithin(path,other)),'Overlapping installation paths')
  }
  independentFiles(base,recheck(resolve(base),input))
  return install(output,base,roots,threeFields,plan,pin,check)
}

function install(output,base,roots,maps,planFor,pin,check) {
  const sources = new Map()
  for (const [i,root] of roots.entries()) {
    assert(!isWithin(output,root),'Generation inside output')
    const {id} = maps[i]
    if (pin === neroxis114 || pin === neroxis116) assert(readdirSync(root).includes(id),'Unexpected generated field name '+id)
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
  ])
  const [count,run] = modes.get(mode) ?? []
  assert(output && args.length === count && args.every(Boolean),
    'Use install <output> <T536> <T538-root>, install-eight <output> <sim-113> or install-114/116 <output> <matching sim-114/116> with <T525-root> <T538-root> <T547-root>, or verify[-eight|-114|-116] <library>')
  console.log(JSON.stringify(run(output,...args)))
}
