import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { generators, packageSelection, playScript } from '../tools/package.mjs'
import { localLauncher } from '../tools/local-launcher.mjs'

const local = '--local-launcher'
const native = '--native-launcher'
const read = name => readFileSync(new URL('../runtime/' + name, import.meta.url))

test('local launchers are an explicit, exclusive installation choice', async () => {
  for (const args of [['build', 'out', 'bin', 'faf'], ['verify', 'out']]) {
    for (const edition of ['sim-32', 'sim-33', 'sim-34']) {
      const flags = ['--edition', edition]
      const expected = { edition, nativeLauncher: false, localLauncher: true, args }
      assert.deepEqual(packageSelection(Object.freeze([...flags, local, ...args])), expected)
      if (edition === 'sim-32') assert.deepEqual(packageSelection([local, ...args]), expected)
      for (const modes of [[local, native], [native, local], [local, local]]) {
        assert.throws(() => packageSelection([...flags, ...modes, ...args]))
      }
      assert.throws(() => packageSelection([...flags, ...args, local]))
      assert.throws(() => packageSelection([local, ...flags, ...args]))
    }
  }
  assert.equal((await generators('sim-32', false, true)).localLauncher, true)
  assert.equal((await generators('sim-34', true)).localLauncher, false)
  await assert.rejects(generators('sim-34', true, true))
  for (const value of [1, [], null, 'false']) await assert.rejects(generators('sim-32', false, value))
})

test('only the two pinned historical launchers accept the local startup profile', () => {
  const ps = playScript(read('Play.ps1'), false)
  const cmd = read('Play.cmd')
  for (const [file, before, expected] of [
    ['Play.ps1', ps, '99a51071960c09b20856eff57d2f248d795155adb21c937c354dae00882a62b3'],
    ['Play.cmd', cmd, 'eb57f20f284850e327e0b0f939802f000d54187b99cf02c3c0c01dc72a5771d7'],
  ]) {
    const source = Buffer.from(before)
    const after = localLauncher(file, source)
    assert.deepEqual(source, before)
    assert.equal(hash('sha256', after), expected)
    const text = after.toString('utf8')
    assert.ok(!text.includes('\r') && text.endsWith('\n'))
    for (const flag of ['nolauncher','nosound','nomovie','notelemetry','nobugreport','nosteam']) {
      assert.equal(text.split('/' + flag).length, 2, flag)
    }
    for (const variable of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP','SCFA_ONLINE_VAULT']) {
      assert.ok(text.includes(file.endsWith('.cmd') ? '"' + variable + '=' : "['" + variable + "']"), variable)
    }
    assert.ok(!text.includes('NativeNegotiation'))
    assert.throws(() => localLauncher(file, before.subarray(1)))
    assert.throws(() => localLauncher(file, after))
  }
  assert.throws(() => localLauncher('Play.ps1', read('Play.ps1')))
  assert.throws(() => localLauncher('Play.cmd', ps))
  assert.throws(() => localLauncher('Maps.cmd', cmd))
})
