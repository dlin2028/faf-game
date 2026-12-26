import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const source = path => import(pathToFileURL(resolve(root, 'generators', path)))
const { designs } = await source('models.mjs')
const { animate } = await source('model/motion.mjs')
const { writeSCA } = await source('model/format.mjs')
const reference = resolve(root, 'spec/reference')
const clips = 'units/url0001/url0001_awalk02.sca'
const family = designs(reference).find(row => row.path === '/units/url0001/url0001_lod0.scm')
export const rig = family.design
const { bones, dims } = rig
const [base,, torso] = bones
const walk = animate(rig, '/' + clips, true)
const encode = tracks => writeSCA(21, 2, tracks)
const hash = data => createHash('sha256').update(data).digest('hex')

assert.equal(bones.length, 24)
assert.equal(walk.at(-1).name, torso.name)
assert.deepEqual(base.rotation, [1, -5 * 2 ** -25, 0, 0])
assert.deepEqual(torso.rotation, [1, 8 * 2 ** -25, 0, 0])

const rise = t => dims[1] * .009 * (1 - Math.cos(4 * Math.PI * t))
const g3 = walk.slice(0, 6).concat({
  name: torso.name,
  sample(t) {
    const [x,y,z] = torso.local
    const a = .018 * Math.sin(2 * Math.PI * t)
    const c = Math.cos(a), s = Math.sin(a), pitch = torso.rotation[1]
    return [x, y + rise(t), z, c, c * pitch, s, -s * pitch]
  }
})

const pins = readFileSync(resolve(reference, 'fixtures/T38/travel-receipts.tsv'), 'utf8')
const identities = new Map(pins.trim().split(/\r?\n/).slice(1).map(line => line.split('\t')))
export const baseline = encode(g3)
assert.equal(hash(encode(walk)), identities.get('G0'))
assert.equal(hash(baseline), identities.get('G3'))

const fixed = new Map(g3.map(track => [track.name, track]))
for (const bone of bones) {
  if (bone.parent > 0 || fixed.has(bone.name)) continue
  const rest = [...bone.local, ...(bone.rotation ?? [1,0,0,0])]
  fixed.set(bone.name, { name: bone.name, sample: () => rest })
}

const sprung = Array.from(fixed.values(), track => {
  const bone = bones.find(b => b.name === track.name)
  if (bone.parent > 0) return track
  return {
    name: track.name,
    sample(t) {
      const key = track.sample(t).slice()
      const d = (dims[1] * .009 + rise(t)) / 2
      if (bone === base) {
        key[1] += d * Math.cos(base.pitch)
        key[2] += d * Math.sin(base.pitch)
      } else {
        key[1] -= d
      }
      return key
    }
  }
})

export const arms = { A: encode([...fixed.values()]), B: encode(sprung) }
export const paths = Object.fromEntries(Object.keys(arms).map(arm =>
  [arm, resolve(root, 'out/diagnostics/t55', arm, clips)]))

if (import.meta.main) {
  const emit = process.argv[2] === '--emit'
  assert.deepEqual(process.argv.slice(2), emit ? ['--emit'] : [])
  console.log('arm\tbytes\tsha256')
  for (const [arm, bytes] of Object.entries(arms)) {
    if (emit) {
      const path = paths[arm]
      mkdirSync(dirname(path), { recursive: true })
      if (!existsSync(path)) writeFileSync(path, bytes, { flag: 'wx' })
      assert.ok(readFileSync(path).equals(bytes), 'Existing output differs for ' + arm)
    }
    console.log([arm, bytes.length, hash(bytes)].join('\t'))
  }
}
