import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createHash } from "node:crypto"

const products = {
  "ual0001_lod0.scm": "11dffd2d4c0686285d8950ab8b9772dc9ec4070e8c83309b4c022be64acd9f43",
  "ual0001_lod1.scm": "7edf8fea98905623f0bd12e89f2acbb820f484d7a5e42c09bb1b1c0be02dadf1",
  "ual0001_awalk.sca": "31e82d52fdbdb78db3539c366d952314f419d849176dd4857c50eef76c138161"
}
const text = name => readFileSync(new URL(name + ".tsv", import.meta.url), "utf8").replaceAll("\r\n", "\n")
function records(name) {
  const [head, ...rows] = text(name).trimEnd().split("\n")
  const keys = head.split("\t")
  assert.equal(keys.length, new Set(keys).size)
  return rows.map(row => {
    const values = row.split("\t")
    assert.equal(values.length, keys.length)
    assert(values.every(s => /^[A-Za-z0-9_.+-]+$/.test(s)))
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  })
}
const load = () => Object.fromEntries(["inputs", "pins", "products", "runs", "outcomes", "samples", "reserved-reference"].map(name => [name, records(name)]))
const endpointIDs = records("../brackets").flatMap(r => [r.lower_id, r.upper_id])
const edgeRows = [...records("../main/results"), ...records("../fine/results")]
const groups = ["edge", "reserved", "prior"]
const count = (rows, field, value) => rows.filter(x => x[field] === value).length

function checkInputs(data) {
  const { inputs, pins, outcomes } = data
  const ids = inputs.map(x => x.id)
  assert.equal(inputs.length, 122)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(ids.slice(0, 12), endpointIDs)
  assert.deepEqual(outcomes.map(x => x.id), ids)
  assert.deepEqual(pins.map(x => x.id), ids)
  assert.deepEqual(groups.map(g => count(inputs, "group", g)), [57, 4, 61])
  assert.deepEqual(groups.map(g => count(inputs.filter(x => x.group === g), "kit", "true")), [4, 4, 10])
  for (const pin of pins) {
    for (const [k, value] of Object.entries(pin)) if (k !== "id") assert.match(value, /^[0-9a-f]{64}$/)
    assert.equal(pin.server_sha256, "d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b")
    assert.notEqual(pin.clean_sha256, pin.observer_sha256)
  }
  assert.equal(data.products.length, 3)
  assert.deepEqual(Object.fromEntries(data.products.map(x => [x.id, x.sha256])), products)
  const ledger = data["reserved-reference"]
  assert.equal(ledger.length, 444)
  for (const input of inputs.filter(x => x.group === "reserved")) {
    const selected = ledger.filter(x => x.id === input.id)
    assert.equal(selected.length, 111)
    for (const [i, row] of selected.entries()) {
      assert.equal(row.beat, String(i))
      assert.match(row.state, /^[0-9a-f]{16}$/)
      assert.match(row.check, i % 50 === 0 ? /^[0-9a-f]{32}$/ : /^-$/)
    }
  }
}

function checkSamples(samples, input, run) {
  const idle = input.target === "-"
  const moved = run.first_motion !== "-"
  const begin = Number(run.created)
  const ticks = [30, 31, +input.stop]
  if (moved) ticks.push(+run.first_motion)
  if (!idle) ticks.push(begin - 1, begin, begin + 1, begin + 2, begin + 11)
  assert.deepEqual(samples.map(row => +row.tick), ticks.sort((a, b) => a - b))
  assert.equal(run.first_projectile, "31")
  assert.equal(run.issued, String(!idle))
  assert.equal(run.result, idle ? "idle" : moved ? "moved" : "static")
  assert.equal(run.walk_read, String(moved))
  if (!idle) {
    assert(Number.isInteger(begin) && begin > 31 && begin + 11 <= +input.stop)
    for (const field of ["next_projectile", "first_usage"]) assert.equal(+run[field], begin + 1)
    for (const field of ["first_progress", "first_health_gain"]) assert.equal(+run[field], begin + 2)
    assert.equal(+run.usage_ticks, input.stop - begin)
  } else {
    for (const field of ["created", "next_projectile", "first_usage", "first_progress", "first_health_gain"]) assert.equal(run[field], "-")
    assert.equal(run.usage_ticks, "0")
  }
  for (const x of samples) {
    assert.equal(x.provider, run.provider)
    const tick = +x.tick
    if (!moved || tick < +run.first_motion) assert.deepEqual([x.builder_x, x.builder_y, x.builder_z], [input.x, input.y, input.z])
    if (moved && tick === +run.first_motion) assert.notDeepEqual([x.builder_x, x.builder_y, x.builder_z], [input.x, input.y, input.z])
    if (tick === begin) assert.deepEqual([x.builder_x, x.builder_y, x.builder_z], [run.builder_x, run.builder_y, run.builder_z])
    assert.equal(+x.mass_usage > 0, !idle && tick > begin)
    assert.equal(+x.energy_usage > 0, !idle && tick > begin)
    if (!idle && tick >= begin) {
      assert.equal(x.target_id, "1")
      assert.deepEqual([x.site_x, x.site_y, x.site_z], [run.accepted_x, run.accepted_y, run.accepted_z])
      assert.equal(+x.progress > 0, tick >= begin + 2)
      assert.equal(+x.health > 1, tick >= begin + 2)
    } else assert.deepEqual([x.target_id, x.site_x, x.site_y, x.site_z, x.progress, x.health], Array(6).fill("-"))
  }
}

function checkRun(run, input, ref, exact) {
  const p = run.provider
  assert.equal(run.reader_sha256, "4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284")
  assert.equal(run.generated_model_sha256, p === "reference" ? "-" : products["ual0001_lod0.scm"])
  assert.equal(run.exact, exact)
  assert.equal(run.result, ref.result)
  assert.equal(+run.states, +input.stop + 1)
  assert.equal(run.views, run.states)
  assert.equal(+run.checks, Math.floor(input.stop / 50) + 1)
  assert.equal(+run.observed_ticks, input.stop - 29)
  if (exact === "true") {
    assert.equal(run.created, ref.created)
    assert.equal(run.entries, ref.entries)
    for (const key of ["native_mismatches", "exit", "different_states", "different_checks", "different_views", "different_entries", "different_samples"]) assert.equal(run[key], "0")
    for (const key of ["first_state", "first_check", "first_view", "first_entry", "entry_types", "first_builder", "first_structure", "first_later_projectile", "first_army", "first_sample"]) assert.equal(run[key], "-")
  } else {
    assert.equal(run.exact, "false")
    assert(+run.different_states + +run.different_checks + +run.different_views + +run.different_entries + +run.different_samples > 0)
  }
}

function checkCases(data) {
  const { inputs, outcomes, samples, runs } = data
  assert.equal(runs.length, 262)
  const publicByCase = new Map()
  for (const sample of samples) {
    const key = sample.id + "/" + sample.provider
    if (!publicByCase.has(key)) publicByCase.set(key, [])
    publicByCase.get(key).push(sample)
  }
  assert.equal(publicByCase.size, runs.length)
  for (const [index, input] of inputs.entries()) {
    const { id, group } = input
    const roles = input.kit === "true" ? ["reference", "reach", "kit"] : ["reference", "reach"]
    const out = outcomes[index]
    assert.equal(out.group, group)
    assert.equal(out.id, id)
    const prior = edgeRows.find(x => x.id === id)
    if (group === "edge") {
      assert.equal(out.reference, prior.reference)
      assert.equal(out.reflection, prior.candidate)
    }
    if (group === "reserved") assert.equal(out.reflection, "-")
    const rows = runs.filter(x => x.id === id)
    assert.deepEqual(rows.map(x => x.provider), roles)
    assert.equal(out.result, rows[0].result)
    if (input.kit === "false") assert.deepEqual([out.kit, out.kit_exact], ["-", "-"])
    const base = publicByCase.get(id + "/reference")
    for (const run of rows) {
      const p = run.provider
      const exact = p === "reference" ? "true" : out[p + "_exact"]
      const subset = publicByCase.get(id + "/" + p)
      assert.equal(run.created, out[p])
      checkRun(run, input, rows[0], exact)
      checkSamples(subset, input, run)
      if (exact === "true") assert.deepEqual(subset, base.map(x => ({ ...x, provider: p })))
    }
  }
}

test("T22 reach uses frozen products, original recordings and four new controls", () => {
  for (const [file, digest] of Object.entries(frozen)) {
    assert.equal(createHash("sha256").update(text(file)).digest("hex"), digest, file)
  }
  checkInputs(load())
})

test("T22 reach compares every selected public sample, outcome and lane", () => {
  const data = load()
  checkCases(data)
  assert.equal(data.outcomes.filter(r => r.group === "edge" && r.reflection !== r.reference).length, 21)
  assert.equal(data.outcomes.filter(r => r.group === "prior" && r.reflection !== r.reference).length, 0)
  assert.deepEqual(data.outcomes.filter(r => r.reach_exact === "false").map(r => r.id), failedReach)
  assert.deepEqual(data.outcomes.filter(r => r.kit_exact === "false").map(r => r.id), failedKit)
})

for (const [what, mutate] of [
  ["a changed model identity", d => { d.runs[1].generated_model_sha256 = "0".repeat(64) }],
  ["a lost check on a reserved trial", d => { d["reserved-reference"][50].check = "-" }],
  ["an omitted kit sample", d => { d.samples.splice(d.samples.findIndex(x => x.provider === "kit"), 1) }],
  ["a changed resource store", d => { d.samples.find(x => x.provider === "reach").energy_store = "0" }],
  ["an altered creation time", d => { d.outcomes[0].reach = "99" }],
  ["a late entry despite matching states", d => { d.runs[1].first_entry = "100" }],
  ["an unobserved travel suffix", d => { d.runs.find(x => x.id === "travel").observed_ticks = "50" }]
]) {
  test("T22 reach rejects " + what, () => {
    const data = load()
    mutate(data)
    assert.throws(() => { checkInputs(data); checkCases(data) }, assert.AssertionError)
  })
}

const frozen = {
  "pins": "6419ef28f685d4aab46a8e57dab5acd4a3342a4d1187e24a32adfb19f35a52d1",
  "inputs": "22b54e70e21fdaf4292fd2224c43227b6c53971c620f5f44c5e32c2c3b3e8a90",
  "reserved-reference": "baa20b42d2d253fd361992f13fb862e6ff39368da240c0a8224288600903a40b",
  "outcomes": "7c098f8f8c9eda6ff181c61e7e78366f055b83e6b5200c38f33726ad269af85c"
}
const failedReach = []
const failedKit = []
