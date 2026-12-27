import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { generators, packageSelection, playScript } from '../tools/package.mjs'
import { parseArgs } from '../tools/trial.mjs'

const base = ['--edition', 'sim-34']
const flag = '--native-launcher'
const install = ['build', 'target', 'engine', 'packages']
const verify = ['verify', 'target']

test('native launcher selection belongs only to the sim-34 package', async () => {
  for (const args of [install, verify]) {
    const source = Object.freeze([...base, flag, ...args])
    assert.deepEqual(packageSelection(source), { edition: 'sim-34', nativeLauncher: true, localLauncher: false, args })
    assert.deepEqual(packageSelection(args), { edition: 'sim-32', nativeLauncher: false, localLauncher: false, args })
    for (const edition of ['sim-32', 'sim-33', 'sim-34']) {
      assert.deepEqual(packageSelection(['--edition', edition, ...args]),
        { edition, nativeLauncher: false, localLauncher: false, args })
    }
    for (const bad of [
      [flag, ...args], ['--edition', 'sim-33', flag, ...args],
      ['--edition', 'sim-32', flag, ...args], [flag, ...base, ...args],
      [...base, flag, flag, ...args], [...base, ...args, flag], [...base, 'build', flag, 'a', 'b'],
    ]) assert.throws(() => packageSelection(bad))
  }
  for (const edition of ['sim-32', 'sim-33', undefined])
    await assert.rejects(generators(edition, true))
  for (const value of [null, 1, [], 'false']) await assert.rejects(generators('sim-34', value))
  assert.equal((await generators('sim-34', true)).nativeLauncher, true)
  assert.equal((await generators('sim-34')).nativeLauncher, false)
  assert.throws(() => parseArgs([...base, flag, 'path', 'output']))
})

test('historical packages keep the original launcher and reject source drift', () => {
  const source = readFileSync(new URL('../runtime/Play.ps1', import.meta.url))
  const old = playScript(source, false)
  assert.equal(old.length, 12521)
  assert.equal(hash('sha256', old), '7036014e323b9a102234be18b8c68af82e139b0637b60a0bb142004f588a96d0')
  assert(!old.includes('NativeNegotiation'))
  assert(source.includes('NativeNegotiation'))
  assert.deepEqual(playScript(source, true), source)
  for (const malformed of [old, source.subarray(1), Buffer.concat([source, Buffer.from('extra\n')])]) {
    assert.throws(() => playScript(malformed, false))
    assert.throws(() => playScript(malformed, true))
  }
})
