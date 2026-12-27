import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {build} from './stage.mjs'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const source = readFileSync(new URL('results-inputs.tsv', import.meta.url), 'utf8').trimEnd().split(/\r?\n/)
const prefix = '/maps/t92_probe.v0001/t92_probe'

test('recreate the five actual input identities and the measured receipt for every T92 run', () => {
  assert.equal(source[0], 'key\tarm\tmanifest\tmatch\tterrain\tsave\tscenario\tscript')
  assert.equal(source.length, 19)
  const seen = new Set()
  for (const row of source.slice(1)) {
    const [key, arm, manifest, ...inputs] = row.split('\t')
    assert.equal(seen.has(key), false)
    seen.add(key)
    const files = []
    for (const [file, bytes] of build(arm)) {
      files.push({file, size: bytes.length, sha256: sha(bytes)})
    }
    assert.deepEqual(files.map(r => r.sha256), inputs, key)
    const receipt = {protocol: 'T92', arm, scenario: prefix + '_scenario.lua', files}
    assert.equal(sha(JSON.stringify(receipt, null, 2) + '\n'), manifest, key)
  }
})
