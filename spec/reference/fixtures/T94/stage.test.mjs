import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync, mkdtempSync, readdirSync, readFileSync, rmdirSync, unlinkSync} from 'node:fs'
import {join, resolve} from 'node:path'
import test from 'node:test'
import {build as t92} from '../T92/stage.mjs'
import {build, stage} from './stage.mjs'

const prefix = 'mount/maps/t92_probe.v0001/t92_probe'
const terrain = prefix + '.scmap'
const anchor = t92('D')
const names = [...anchor.keys()]
const rows = readFileSync(new URL('README.md', import.meta.url), 'utf8')
  .split(/\r?\n/).filter(line => /^\| [A-Z]+0? \| [AR] \|/.test(line))
  .map(line => line.split('|').slice(1, -1).map(v => v.trim()))
const arms = 'D DW P L0 S0 L E S H J RD RW'.split(' ')

function classify(map) {
  const at = 34 + map.readUInt32LE(30) + 16
  const flag = at + 2 * 257 ** 2 + 100
  const q = map[flag] ? 128 * map.readFloatLE(flag + 1) : -Infinity
  const wet = new Uint8Array(257 ** 2)
  let minimum = Infinity, count = 0, level = 0, full = 0, any = 0
  for (let i = 0; i < wet.length; i++) {
    const value = map.readUInt16LE(at + 2 * i)
    minimum = Math.min(minimum, value)
    if (value === q) level++
    if (value < q) {
      wet[i] = 1
      count++
    }
  }
  for (let z = 0; z < 256; z++) {
    for (let x = 0; x < 256; x++) {
      const i = z * 257 + x
      const n = wet[i] + wet[i + 1] + wet[i + 257] + wet[i + 258]
      if (n === 4) full++
      if (n > 0) any++
    }
  }
  return [map[flag] ? q - minimum : 'off', count, level, full, any].map(String)
}

test('every byte and the wet, level and cell counts agree with the numeric protocol', () => {
  assert.deepEqual(rows.map(row => row[0]), arms)
  for (const [arm, site, enabled, q, ...counts] of rows) {
    const files = build(arm)
    assert.deepEqual([...files.keys()], names)
    const expected = t92('B').get(terrain)
    const [cx, cz] = site === 'A' ? [128, 32] : [136, 40]
    for (const [radius, word] of [[6, 1984], [5, 1920], [4, 1856], [3, 1792]]) {
      for (let z = cz - radius; z <= cz + radius; z++) {
        for (let x = cx - radius; x <= cx + radius; x++) {
          expected.writeUInt16LE(word, 262322 + 514 * z + 2 * x)
        }
      }
    }
    expected[162] = arm === 'P' ? 33 : 32
    expected[394520] = Number(enabled)
    expected.writeFloatLE(Number(q) / 128, 394521)
    for (const name of names) {
      const want = name === terrain ? expected : anchor.get(name)
      assert.ok(files.get(name).equals(want), arm + ' ' + name)
    }
    assert.deepEqual(classify(files.get(terrain)), counts, arm)
  }
  for (const arm of ['D', 'DW']) assert.deepEqual(build(arm), t92(arm))
})

test('staging rejects unknown arms, unsafe tags and reuse and preserves the T92 virtual path', () => {
  for (const key of ['B', 'dw', 'XDW', 'constructor', '', undefined]) assert.throws(() => build(key), /Unknown T94 arm/)
  for (const tag of ['ab', '..', 'a/../b', 'Tag', 'a:b', 'con', 'lpt9', 'z'.repeat(33), 123]) {
    assert.throws(() => stage('D', tag), /Invalid attempt tag/)
  }
  const tag = 'selftest'
  const home = mkdtempSync(resolve('test-t94-'))
  const dir = stage('S', tag, home)
  assert.equal(dir, resolve(home, 'staged', tag))
  try {
    assert.throws(() => stage('DW', tag, home), {code: 'EEXIST'})
    assert.throws(() => stage('S', tag, join(dir, 'match.lua')), /Unsafe staging directory/)
    const files = build('S')
    const receipt = JSON.parse(readFileSync(join(dir, 'manifest.json')))
    assert.deepEqual(receipt, {
      protocol: 'T94', arm: 'S', scenario: prefix.slice(5) + '_scenario.lua',
      files: [...files].map(([file, bytes]) => ({
        file, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
      })),
    })
    assert.deepEqual(readdirSync(dir).sort(), ['manifest.json', 'match.lua', 'mount'])
    assert.deepEqual(readdirSync(join(dir, 'mount')), ['maps'])
    assert.deepEqual(readdirSync(join(dir, 'mount/maps')), ['t92_probe.v0001'])
    assert.deepEqual(readdirSync(join(dir, 'mount/maps/t92_probe.v0001')).sort(),
      names.slice(1).map(name => name.split('/').at(-1)).sort())
    for (const [name, bytes] of files) {
      const path = join(dir, name)
      assert.ok(lstatSync(path).isFile())
      assert.ok(readFileSync(path).equals(bytes), name)
    }
  } finally {
    for (const name of [...names, 'manifest.json']) unlinkSync(join(dir, name))
    for (const sub of ['mount/maps/t92_probe.v0001', 'mount/maps', 'mount', '.']) rmdirSync(join(dir, sub))
    rmdirSync(join(home, 'staged'))
    rmdirSync(home)
  }
})
