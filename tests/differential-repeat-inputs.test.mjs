import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pins from '../spec/reproduction/pins.json' with { type: 'json' }
import { generate, familyCases, writeCases } from '../tools/differential/cases.mjs'
import { repeat } from '../tools/differential/repeat.mjs'
import { sha256 } from '../tools/files.mjs'

test('T798 rejects a different recording in the last batch before starting the first one', async t => {
  const root = mkdtempSync(join(tmpdir(), 'repeat-source-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const before = '1'.repeat(64), pin = '2'.repeat(64)
  const file = (...names) => join(root, ...names)
  const jobs = familyCases('staticPilot')
  const inputs = []
  const batches = ['first', 'last'].map((name, i) => {
    const options = jobs.slice(i * 2, (i + 1) * 2)
    assert.equal(options.length, 2)
    const work = name + '-work', cases = name + '-cases', priorBatch = name + '-prior'
    writeCases(file(cases), options)
    mkdirSync(file(priorBatch))
    const verified = { pin: before, overlay: null, cases: options.map(o => o.id),
      engine: '3478e1617c8d20e97d5ec1789c58b70ebf759406', tools: pins.tools }
    writeFileSync(file(priorBatch, 'verified.json'), JSON.stringify(verified))
    for (const option of options) {
      const { job } = generate(option)
      const { id, digest, field: variant, cap } = job
      const replay = id + '.scfareplay', tape = Buffer.from(id)
      mkdirSync(file(work, 'screened', id), { recursive: true })
      mkdirSync(file(priorBatch, id))
      const manifest = file(work, 'screened', id, 'manifest.json')
      const bytes = JSON.stringify({ id, digest, variant, cap, replay, replaySHA256: sha256(tape), replayBytes: tape.length })
      const record = { job, candidate: before, overlay: null, manifest: sha256(bytes), replay: sha256(tape) }
      const path = file(priorBatch, id, 'record.json')
      writeFileSync(file(work, replay), tape)
      writeFileSync(manifest, bytes)
      writeFileSync(path, JSON.stringify(record))
      inputs.push({ manifest, path, record, bytes, tape, replay: file(work, replay) })
    }
    return { name, work, cases, priorBatch }
  })
  const plan = file('plan.json')
  writeFileSync(plan, JSON.stringify({ before, batches }))
  const kit = file('kit'), bin = file('no-tools')
  mkdirSync(kit)
  writeFileSync(join(kit, 'manifest.json'), '{}')
  const sample = inputs.at(-1)
  let attempt = 0
  async function rejected(pattern) {
    const out = file('out' + ++attempt)
    await assert.rejects(repeat({ plan, kit, pin, bin, out, grouped: true }), e => {
      assert.equal(e.message, 'Unfinished installation group')
      assert.match(e.cause.message, pattern)
      return true
    })
    const receipt = JSON.parse(readFileSync(join(out, 'incomplete.json')))
    assert.deepEqual(receipt.incomplete.flatMap(r => r.ids), jobs.map(j => j.id))
    assert(!existsSync(join(out, 'batch-first')))
  }
  writeFileSync(sample.manifest, sample.bytes + '\n')
  await rejected(/reference manifest/)
  writeFileSync(sample.manifest, sample.bytes)
  writeFileSync(sample.path, JSON.stringify({ ...sample.record, replay: inputs[0].record.replay }))
  await rejected(/reference identity/)
  writeFileSync(sample.path, JSON.stringify(sample.record))
  writeFileSync(sample.replay, Buffer.alloc(sample.tape.length))
  await rejected(/Unexpected contents/)
  writeFileSync(sample.replay, sample.tape)
  await rejected(/Installation manifest changed/)
})
