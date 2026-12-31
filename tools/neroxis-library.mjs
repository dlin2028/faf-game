import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkedFile, distinct, publish, sha256 } from './files.mjs'
import { fieldRecipe, verifyField } from './neroxis.mjs'
import { fields, plateau, six } from './neroxis-field.mjs'
import { libraryLauncher } from './neroxis-launcher.mjs'
import { neroxis112, verifyPlayer } from './neroxis-player.mjs'
import { recheck } from './package.mjs'

export const libraryPin = '8e3baac83b0e64aedc9f756eeb3385799e8c90aae09f25f0180db017abb7fd30'
const source = 'tools/neroxis-library.mjs'
const { version, files } = fieldRecipe(six.id)

export function sixEntry() {
  const text = readFileSync(new URL('../spec/reference/fixtures/T538/markers.tsv',import.meta.url),'utf8')
    .replaceAll('\r\n','\n')
  assert.equal(sha256(text),'28c65c3dd7380f72aed4d905c3f63594926a4023d4746baf95b17cc24d3f071e')
  const markers = text.trimEnd().split('\n').slice(1).map(row => row.split('\t'))
  const points = kind => markers.filter(r => r[1] === kind).map(r => [+r[4],+r[6]])
  const starts = points('spawn').map(([x,z],i) => [i+1,x,z])
  const mass = points('mass'), hydro = points('hydro')
  assert.deepEqual([starts.length,mass.length,hydro.length],[six.slots,72,6])
  return { id:six.id, title:six.title, description:'Six starts in three opposing pairs on a 512-unit field.',
    side:512, wet:true, slots:six.slots, series:'Neroxis', starts, mass, hydro }
}

export function sixSession(input) {
  const parts = input.toString('utf8').split('\n}\nlocal personalities = ')
  assert.equal(parts.length,2)
  assert.equal(parts[0].split('\n').length,63)
  const armies = Array.from({length:six.slots},(_,i) => 'ARMY_'+(i+1))
  const terrain = six.scenarioFile.replace(/_scenario\.lua$/,'.scmap')
  const line = '    {"'+six.scenarioFile+'","'+terrain+'",{'+armies.map(s => JSON.stringify(s)).join(',')+'}},'
  return Buffer.from(parts[0]+'\n'+line+'\n}\nlocal personalities = '+parts[1])
}

function picker(input) {
  const directory = JSON.parse(input)
  assert.equal(directory.fields.length,62)
  assert.equal(directory.fields.at(-1).id,plateau.id)
  directory.fields.push(sixEntry())
  return Buffer.from(JSON.stringify(directory)+'\n')
}

export function libraryPlan(base) {
  const read = path => readFileSync(checkedFile(base,path))
  const original = read('manifest.json')
  assert.equal(sha256(original),neroxis112,'Expected T536')
  const manifest = JSON.parse(original)
  assert.deepEqual(manifest.scenarios.at(-1),plateau)
  const updates = new Map()
  for (const path of ['Play.ps1','Maps.ps1','content/field/session.lua','fields.json']) {
    const row = manifest.files.find(r => r.path === path)
    const input = read(path)
    assert.equal(sha256(input),row.sha256)
    const value = path === 'fields.json' ? picker(input) :
      path.endsWith('.lua') ? sixSession(input) : libraryLauncher(input,path,fields)
    updates.set(path,value)
    Object.assign(row,{bytes:value.length,sha256:sha256(value),reference:source})
  }
  manifest.scenarios.push(six)
  for (const {path,bytes,sha256} of files) {
    manifest.files.push({ path:'content/maps/'+six.id+'/'+path, bytes, sha256, source:'neroxis',
      reference:'spec/reference/fixtures/T538/map.json', revision:version })
  }
  distinct(manifest.files,'path')
  manifest.files.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  const bytes = Buffer.from(JSON.stringify(manifest,null,2)+'\n')
  return { manifest, updates, bytes, identity:sha256(bytes) }
}

export function verifyLibrary(root) {
  const manifest = recheck(resolve(root),libraryPin)
  assert.equal(manifest.scenarios.length,63)
  assert.deepEqual(manifest.scenarios.slice(-2),fields)
  const maps = fields.map(({id}) => verifyField(join(root,'content','maps',id),id))
  return { manifest:libraryPin, files:manifest.files.length, bytes:manifest.files.reduce((sum,r) => sum+r.bytes,0), maps }
}

export function installLibrary(output,base,generated) {
  verifyPlayer(base,neroxis112)
  const folder = join(generated,six.id)
  verifyField(folder,six.id)
  const plan = libraryPlan(base)
  assert.equal(plan.identity,libraryPin,'Unexpected library profile')
  const prefix = 'content/maps/'+six.id+'/'
  publish(output,[base,generated],({draft,write,copy}) => {
    for (const row of plan.manifest.files) {
      const {path} = row
      if (plan.updates.has(path)) write(path,plan.updates.get(path))
      else if (path.startsWith(prefix)) copy(checkedFile(folder,path.slice(prefix.length)),path,row)
      else copy(checkedFile(base,path),path,row)
    }
    write('manifest.json',plan.bytes)
    return verifyLibrary(draft)
  })
  return verifyLibrary(output)
}

if (import.meta.main) {
  const [mode,output,...args] = process.argv.slice(2)
  assert(output && ((mode === 'install' && args.length === 2 && args.every(Boolean)) ||
    (mode === 'verify' && args.length === 0)), 'Use install <new directory> <T536> <six-seat generation> or verify <library>')
  console.log(JSON.stringify(mode === 'verify' ? verifyLibrary(output) : installLibrary(output,...args)))
}
