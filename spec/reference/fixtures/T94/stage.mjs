import {createHash} from 'node:crypto'
import {lstatSync, mkdirSync, writeFileSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {build as t92} from '../T92/stage.mjs'

const folder = 'mount/maps/t92_probe.v0001'
const prefix = folder + '/t92_probe'
const terrain = prefix + '.scmap'

// Each row selects an authored T92 input, a surface in 1/128 units
// and, only on the reserved flat inputs, a translated copy of the pad.
const arms = new Map([
  ['D', ['D', 1920]], ['DW', ['DW', 1920]], ['P', ['DW', 1920]],
  ['L0', ['D', 1791]], ['S0', ['D', 1793]], ['L', ['DW', 1791]],
  ['E', ['DW', 1792]], ['S', ['DW', 1793]],
  ['H', ['DW', 1855]], ['J', ['DW', 1919]],
  ['RD', ['B', 1920, true]], ['RW', ['W', 1920, true]],
])

export function build(arm) {
  if (!arms.has(arm)) throw Error('Unknown T94 arm')
  const [base, q, shift] = arms.get(arm)
  const files = t92(base)
  const map = files.get(terrain)
  if (map.length !== 509704 || map.readFloatLE(394521) !== 15 || map[162] !== 32) {
    throw Error('Changed T92 terrain format')
  }
  if (shift) {
    const source = t92('D').get(terrain)
    for (let z = 26; z <= 38; z++) {
      const from = 262322 + 2 * (257 * z + 122)
      const to = from + 2 * (257 * 8 + 8)
      source.copy(map, to, from, from + 26)
    }
  }
  map.writeFloatLE(q / 128, 394521)
  if (arm === 'P') map[162] = 33
  return files
}

export function stage(arm, tag, home = process.cwd()) {
  if (typeof tag !== 'string' || !/^[a-z][a-z0-9]{2,31}$/.test(tag) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(tag)) throw Error('Invalid attempt tag')
  const inputs = build(arm)
  const parent = resolve(home, 'staged')
  for (const dir of [resolve(home, '..'), resolve(home), parent]) {
    if (dir === parent) {
      try { mkdirSync(dir) } catch (e) { if (e.code !== 'EEXIST') throw e }
    }
    const stat = lstatSync(dir)
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw Error('Unsafe staging directory')
  }
  const root = join(parent, tag)
  mkdirSync(root)
  mkdirSync(join(root, folder), {recursive: true})
  const files = []
  for (const [file, bytes] of inputs) {
    writeFileSync(join(root, file), bytes, {flag: 'wx'})
    files.push({file, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')})
  }
  const receipt = {protocol: 'T94', arm, scenario: prefix.slice('mount'.length) + '_scenario.lua', files}
  writeFileSync(join(root, 'manifest.json'), JSON.stringify(receipt, null, 2) + '\n', {flag: 'wx'})
  return root
}

if (import.meta.main) {
  if (process.argv.length !== 4) throw Error('Usage: node stage.mjs ARM NEWTAG')
  console.log(stage(process.argv[2], process.argv[3]))
}
