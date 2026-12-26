import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const previous = "b50a1a71a6c83867ce48fe127d42ff430cb4db5e7f4dc550126254fdff1286cf"
const reflected = "60004f12021408daace6c0e335b5db3ff061032493f96e397213e2ce02c813f7"
const controls = ["g6k0nl", "g8k1nl", "g11k3nl", "g6k0pl"]
const centres = { 6: [5020, 4467], 8: [5040, 4626], 11: [5057, 4755] }

function read(name) {
  const text = readFileSync(new URL(name + ".tsv", import.meta.url), "utf8").trimEnd()
  const [head, ...lines] = text.split(/\r?\n/)
  const fields = head.split("\t")
  assert.equal(fields.length, new Set(fields).size)
  return lines.map(line => {
    const values = line.split("\t")
    assert.equal(fields.length, values.length)
    assert(values.every(value => /^[A-Za-z0-9+_.-]+$/.test(value)))
    return Object.fromEntries(fields.map((field, i) => [field, values[i]]))
  })
}

const load = group => Object.fromEntries(
  ["inputs", "pins", "reference", "samples", "runs", "results"].map(name => [name, read(group + "/" + name)])
)
function one(rows, id, provider) {
  const found = rows.filter(row => row.id === id && (!provider || row.provider === provider))
  assert.equal(found.length, 1, id)
  return found[0]
}
function prediction(range, degrees, step) {
  const angle = Math.round(100 * Math.abs(degrees))
  const centre = centres[range][degrees < 0 ? 0 : 1] + 3600 * Number(step)
  if (angle === centre) return "-"
  return String((angle < centre ? 55 : 56) + Number(step))
}
function events(samples, input, run) {
  const beat = +run.created
  assert.deepEqual(samples.map(x => +x.tick), [30, 31, beat - 1, beat, beat + 1, beat + 2, beat + 11, 110])
  for (const row of samples) {
    assert.deepEqual([row.builder_x, row.builder_y, row.builder_z], [input.x, input.y, input.z])
    const present = +row.tick >= beat
    assert.equal(row.target_id, present ? "1" : "-")
    assert.deepEqual([row.site_x, row.site_y, row.site_z], present ? ["128.5", "16", "128.5"] : ["-", "-", "-"])
    assert.equal(+row.mass_usage > 0, +row.tick > beat)
    assert.equal(+row.energy_usage > 0, +row.tick > beat)
    if (present) {
      assert.equal(+row.health > 1, +row.tick >= beat + 2)
      assert.equal(+row.progress > 0, +row.tick >= beat + 2)
    }
  }
}
function checkRun(run, ref) {
  const { provider } = run
  const beat = +run.created
  const early = Math.min(beat, +ref.created)
  const diff = beat !== +ref.created
  const old = ["single", "full"].includes(provider)
  assert.equal(run.generated_model_sha256, provider === "reference" ? "-" : old ? previous : reflected)
  assert.equal(run.result, "static")
  assert.equal(run.walk_read, "false")
  assert.equal(run.first_motion, "-")
  assert.deepEqual([run.accepted_x, run.accepted_y, run.accepted_z], ["128.5", "16", "128.5"])
  assert.equal(run.first_projectile, "31")
  for (const field of ["next_projectile", "first_usage"]) assert.equal(+run[field], beat + 1)
  for (const field of ["first_progress", "first_health_gain"]) assert.equal(+run[field], beat + 2)
  assert.equal(+run.usage_ticks, 110 - beat)
  assert.equal(run.exact, String(!diff))
  assert.equal(run.native_mismatches, diff ? "1" : "0")
  assert.equal(run.exit, run.native_mismatches)
  for (const name of ["state", "view", "entry", "builder", "structure", "sample"]) {
    assert.equal(run["first_" + name], diff ? String(early) : "-")
  }
  for (const name of ["later_projectile", "army"]) assert.equal(run["first_" + name], diff ? String(early + 1) : "-")
  assert.equal(run.first_check, diff ? "100" : "-")
  assert.equal(run.entry_types, diff ? "e0+n0+u0" : "-")
  for (const name of ["states", "views", "samples"]) assert.equal(+run["different_" + name], diff ? 111 - early : 0)
  assert.equal(run.different_checks, run.native_mismatches)
  assert.equal(+run.different_entries > 0, diff)
}

function verify(data) {
  const { inputs, pins, reference, results, runs, samples } = data
  const ids = inputs.map(row => row.id)
  assert.equal(ids.length, new Set(ids).size)
  assert.deepEqual(results.map(r => r.id), ids)
  assert.deepEqual(pins.map(r => r.id), ids)
  assert.equal(reference.length, 111 * ids.length)
  assert.equal(runs.length, 2 * ids.length + 3 * ids.filter(id => controls.includes(id)).length)
  assert.equal(samples.length, 8 * runs.length)
  for (const input of inputs) {
    const { id } = input
    const pin = one(pins, id)
    assert.equal(pin.server_sha256, "d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b")
    assert.equal(pin.reader_sha256, "4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284")
    for (const [key, value] of Object.entries(pin)) if (key !== "id") assert.match(value, /^[0-9a-f]{64}$/)
    assert.notEqual(pin.observer_sha256, pin.clean_sha256)
    const ledger = reference.filter(row => row.id === id)
    assert.equal(ledger.length, 111)
    for (const [i, row] of ledger.entries()) {
      assert.equal(row.beat, String(i))
      assert.match(row.state, /^[0-9a-f]{16}$/)
      assert.match(row.check, i % 50 === 0 ? /^[0-9a-f]{32}$/ : /^-$/)
    }
    const result = one(results, id)
    assert.equal(input.prediction, prediction(input.range, input.degrees, input.step))
    assert.equal(input.prediction, result.predicted)
    assert.equal(result.result, "static")
    assert.deepEqual([input.x, input.y, input.target], ["128.5", "16", "uab0101"])
    assert.deepEqual([input.requested_x, input.requested_y, input.requested_z], ["128.5", "16", "128.5"])
    assert.equal(128.5 - Number(input.z), Number(input.range))
    for (const key of ["degrees", "range", "step"]) assert.equal(input[key], result[key])
    const ref = one(runs, id, "reference")
    const candidate = one(runs, id, "candidate")
    assert.equal(result.exact, candidate.exact)
    assert.equal(result.first_state, candidate.first_state)
    const observed = samples.filter(x => x.id === id && x.provider === "reference")
    for (const tag of ["reference", "candidate", "single", "full", "kit"]) {
      if (["single", "full", "kit"].includes(tag) && !controls.includes(id)) {
        assert.equal(result[tag], "-")
        continue
      }
      const run = one(runs, id, tag)
      assert.equal(run.created, result[tag])
      checkRun(run, ref)
      const subset = samples.filter(x => x.id === id && x.provider === tag)
      events(subset, input, run)
      if (run.exact === "true") assert.deepEqual(subset, observed.map(x => ({ ...x, provider: tag })))
    }
    assert.equal(result.full, result.single)
    if (controls.includes(id)) assert.equal(result.kit, result.candidate)
  }
}

function bounds(points, brackets) {
  assert.equal(brackets.length, 6)
  for (const range of ["6", "8", "11"]) for (const sign of [-1, 1]) {
    const rows = points.filter(x => x.range === range && x.step === "0" && Math.sign(+x.degrees) === sign)
    rows.sort((x, y) => Math.abs(+x.degrees) - Math.abs(+y.degrees))
    const matches = brackets.filter(r => r.range === range && r.direction === (sign < 0 ? "negative" : "positive"))
    assert.equal(matches.length, 1)
    const b = matches[0]
    assert.equal(+b.observations, rows.length)
    assert(rows.every(x => ["55", "56"].includes(x.reference)))
    const lo = rows.filter(x => x.reference === "55").at(-1)
    const hi = rows.find(x => x.reference === "56")
    assert(lo && hi)
    assert.deepEqual([b.lower_id, b.lower_degrees, b.lower_beat], [lo.id, lo.degrees, "55"])
    assert.deepEqual([b.upper_id, b.upper_degrees, b.upper_beat], [hi.id, hi.degrees, "56"])
    const width = Math.round(100 * (Math.abs(hi.degrees) - Math.abs(lo.degrees)))
    assert(width > 0 && width <= 3)
    assert.equal(+b.width, width / 100)
  }
}

const main = load("main"), fine = load("fine")
const all = [...main.results, ...fine.results]
test("T22 compares all signed inputs and complete-provider controls", () => {
  assert.equal(main.inputs.length, 27)
  assert.equal(main.results.filter(r => r.exact === "false").length, 7)
  assert(main.results.every(x => x.predicted === x.candidate))
  verify(main)
})
test("T22 compares every refinement against its reference", () => verify(fine))
test("Each bracket uses the two closest observed reference beats", () => bounds(all, read("brackets")))
test("A changed heading, premature resource use or altered candidate identity fails", () => {
  for (const mutate of [
    x => { x.inputs[0].degrees = "2" },
    x => { x.samples[0].energy_usage = "4" },
    x => { x.runs[1].generated_model_sha256 = previous }
  ]) {
    const data = load("main")
    mutate(data)
    assert.throws(() => verify(data), assert.AssertionError)
  }
})
test("A wrong endpoint or interval width fails", () => {
  for (const field of ["lower_id", "width"]) {
    const data = read("brackets")
    data[0][field] = "0"
    assert.throws(() => bounds(all, data), assert.AssertionError)
  }
})
