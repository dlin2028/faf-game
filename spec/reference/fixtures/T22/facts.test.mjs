import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"

const read = file => readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n")
const identity = text => createHash("sha256").update(text).digest("hex")
const driver = read("driver.lua")
const reader = "4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284"
const server = "d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b"
const products = read("products.tsv")
assert.equal(identity(products), "2e6f8514b7126287d22b1ec412b82440782e84581d1b3c08cae09b49754fd60e")
const [level0, level1, walk] = records(products)
assert.deepEqual([level0.id, level1.id, walk.id], ["ual0001_lod0.scm", "ual0001_lod1.scm", "ual0001_awalk.sca"])
assert.notEqual(level0.sim6_sha256, level0.candidate_sha256)
assert.notEqual(level1.sim6_sha256, level1.candidate_sha256)
assert.equal(walk.sim6_sha256, walk.candidate_sha256)

const groups = {
  calibration: { prefix: "", size: 53, full: 18, kit: 2, shifts: 8, pins: [
    "a975096c9c7ffcff3b563cb174568d4c8d823d0b80e0cd226663f73f30f6845f",
    "9945afcf18879b846512ce34164ad05d21f2dacff90dc397c8a4267b4917ace3",
    "8e595d7f9452df1fd287c2f83228a3635fc12608bb5a0c03c88b6671e38a9931",
    "518b429c6cb5e05bc5d772646c9a7354b88a4a0abf2f8f5419ddeaaf7043d506"
  ] },
  probes: { prefix: "probes/", size: 4, full: 4, kit: 4, shifts: 4, pins: [
    "66facbc698cac9d6019d39e8adc1c5594623c5c1945ae33e0b8a710573940710",
    "7565a5f6a586beefda5a6cf58ab9fe545e03dde649ed412827d697e692bf1064",
    "fb3a6da8834e495ee7b3d2203a10af0a59fbddb14374afe8319e57cf59db3ac3",
    "1a57c469c1afbf2efd8e92afef80d9293e6d9ffe802a543a426edb0f1f121560"
  ] },
  holdout: { prefix: "holdout/", size: 4, full: 4, kit: 4, shifts: 2, pins: [
    "a1fc3fa10840747c1a499a4553508d5191304d0a1702ef3cc21aabeff7d1066b",
    "34ed94caddef9a0eb685429749a17d9488a9f6e24bfe4d98e2fb5e43c0003c2a",
    "ca37e7c57bc6424d5e26cb655c5a188aa541b2e10d8c4940be93ec0db054cb9a",
    "2c0f1a4a9f174b0bbdb0cb8e3388c626794908ae165d6b59cc2fdb798dcad499"
  ] }
}

function records(text) {
  const [head, ...lines] = text.trimEnd().split("\n")
  const keys = head.split("\t")
  assert.equal(new Set(keys).size, keys.length)
  return lines.map(line => {
    const fields = line.split("\t")
    assert.equal(fields.length, keys.length)
    assert(fields.every(x => /^[A-Za-z0-9_.+-]+$/.test(x)))
    return Object.fromEntries(keys.map((key, index) => [key, fields[index]]))
  })
}

function load(group) {
  const files = ["inputs", "pins", "reference", "samples", "timing", "comparisons", "runs", "candidate", "candidate-samples", "outcomes"]
  return Object.fromEntries(files.map((file, i) => {
    const text = read(group.prefix + file + ".tsv")
    if (i < 4) assert.equal(identity(text), group.pins[i], file)
    return [file, records(text)]
  }))
}

function script(input, observe) {
  const q = [input.qx, input.qy, input.qz, input.qw]
  const site = [input.requested_x, input.requested_y, input.requested_z]
  return driver.replace("origin = {128, 16, 120}", "origin = {" + [input.x, input.y, input.z].join(", ") + "}")
    .replace("orientation = {0, 0, 0, 1}", "orientation = {" + q.join(", ") + "}")
    .replace("'uab0101'", "'" + input.target + "'")
    .replace("site = {128, 16, 128}", "site = {" + site.join(", ") + "}")
    .replace("observe = false", "observe = " + observe)
    .replace("stop = 110", "stop = " + input.stop)
}

function one(rows, where) {
  const selected = rows.filter(row => Object.entries(where).every(([k, v]) => row[k] === v))
  assert.equal(selected.length, 1, JSON.stringify(where))
  return selected[0]
}

function checkComparison(row, earlier, end) {
  const shifted = earlier !== null
  for (const key of ["first_state", "first_view", "first_entry", "first_builder", "first_structure"]) {
    assert.equal(row[key], shifted ? String(earlier) : "-", key)
  }
  assert.equal(row.first_check, shifted ? "100" : "-")
  assert.equal(row.entry_types, shifted ? "e0+n0+u0" : "-")
  for (const key of ["first_later_projectile", "first_army"]) assert.equal(row[key], shifted ? String(earlier + 1) : "-")
  const n = shifted ? end - earlier + 1 : 0
  assert.equal(row.different_states, String(n))
  assert.equal(row.different_views, String(n))
  assert.equal(row.different_checks, shifted ? "1" : "0")
  assert.equal(row.different_entries, String(shifted ? 2 * n + 6 : 0))
}

function checkRun(run, end, fails, moves, model) {
  assert.equal(run.reader_sha256, reader)
  assert.equal(run.generated_model_sha256, model)
  assert.equal(run.exit, fails ? "1" : "0")
  assert.equal(run.native_mismatches, run.exit)
  assert.equal(run.walk_read, String(moves))
  for (const key of ["views", "states", "observed_views", "observed_states", "window_entries"]) {
    assert(Number.isSafeInteger(+run[key]) && +run[key] > end, key)
  }
}

const withoutProvider = ({ provider, ...data }) => data
const xyz = ["x", "y", "z"]
const position = (sample, prefix) => xyz.map(axis => sample[prefix + axis])

function checkEvents(input, timing, samples) {
  const idle = input.id === "idle"
  const moves = ["travel", "backr5d3"].includes(input.id)
  const end = +input.stop
  const t = Number(timing.created)
  const marks = [30, 31, end]
  if (moves) marks.push(56)
  if (!idle) marks.push(t - 1, t, t + 1, t + 2, t + 11)
  assert.deepEqual(samples.map(r => +r.tick), marks.sort((a, b) => a - b))
  assert.equal(timing.result, idle ? "idle" : moves ? "moved" : "static")
  assert.equal(timing.first_motion, moves ? "56" : "-")
  assert.equal(timing.first_projectile, "31")
  if (idle) {
    assert.equal(timing.created, "-")
    assert.deepEqual(position(timing, "accepted_"), ["-", "-", "-"])
  } else {
    assert(Number.isInteger(t) && t > 31 && t + 11 <= end)
    assert.equal(timing.accepted_y, "16")
    assert.deepEqual(position(one(samples, { tick: timing.created }), "builder_"), position(timing, "builder_"))
  }
  for (const key of ["first_usage", "next_projectile"]) assert.equal(timing[key], idle ? "-" : String(t + 1))
  for (const key of ["first_progress", "first_health_gain"]) assert.equal(timing[key], idle ? "-" : String(t + 2))
  assert.equal(timing.usage_ticks, String(idle ? 0 : end - t))
  for (const sample of samples) {
    const beat = +sample.tick
    if (!moves || beat < 56) assert.deepEqual(position(sample, "builder_"), position(input, ""))
    if (moves && beat === 56) assert.notDeepEqual(position(sample, "builder_"), position(input, ""))
    for (const key of ["mass_usage", "energy_usage"]) {
      assert(+sample[key] >= 0)
      assert.equal(+sample[key] > 0, !idle && beat > t)
    }
    if (idle || beat < t) {
      assert.deepEqual([sample.target_id, ...position(sample, "site_"), sample.progress, sample.health], Array(6).fill("-"))
    } else {
      assert.equal(sample.target_id, "1")
      assert.deepEqual(position(sample, "site_"), position(timing, "accepted_"))
      assert.equal(+sample.progress > 0, beat >= t + 2)
      assert.equal(+sample.health > 1, beat >= t + 2)
    }
  }
}

function validate(group, data) {
  const { inputs, pins, reference, samples, timing, comparisons, runs, candidate, outcomes } = data
  const publicRows = data["candidate-samples"]
  const ids = inputs.map(r => r.id)
  assert.equal(new Set(ids).size, group.size)
  assert.equal(inputs.length, group.size)
  assert.equal(timing.length, 2 * group.size + group.full)
  assert.equal(runs.length, timing.length)
  assert.equal(candidate.length, group.size + group.kit)
  assert.equal(comparisons.length, group.size + 2 * group.full)
  assert.deepEqual(pins.map(r => r.id), ids)
  assert.deepEqual(outcomes.map(r => r.id), ids)
  assert.equal(reference.length, inputs.reduce((n, input) => n + +input.stop + 1, 0))
  let shifted = 0
  const expectedSamples = []
  for (const [index, input] of inputs.entries()) {
    const { id } = input
    const end = +input.stop
    const pin = pins[index]
    assert.equal(pin.server_sha256, server)
    assert.equal(pin.clean_sha256, identity(script(input, false)))
    assert.equal(pin.observer_sha256, identity(script(input, true)))
    const ledger = reference.filter(r => r.id === id)
    assert.equal(ledger.length, end + 1)
    for (const [beat, row] of ledger.entries()) {
      assert.equal(row.beat, String(beat))
      assert.match(row.state, /^[0-9a-f]{16}$/)
      assert.match(row.check, beat % 50 === 0 ? /^[0-9a-f]{32}$/ : /^-$/)
    }
    const ref = one(timing, { id, provider: "reference" })
    const single = one(timing, { id, provider: "single" })
    const differing = ref.created !== single.created
    const moves = ref.result === "moved"
    const early = differing ? Math.min(+ref.created, +single.created) : null
    if (differing) {
      assert.equal(Math.abs(+ref.created - +single.created), 1)
      shifted++
    }
    const full = input.full === "1"
    for (const provider of (full ? ["reference", "single", "full"] : ["reference", "single"])) {
      const row = one(timing, { id, provider })
      const subset = samples.filter(r => r.id === id && r.provider === provider)
      const run = one(runs, { id, provider })
      checkRun(run, end, differing && provider !== "reference", moves, provider === "reference" ? "-" : level0.sim6_sha256)
      checkEvents(input, row, subset)
      if (provider === "full") assert.deepEqual(withoutProvider(row), withoutProvider(single))
      if (provider !== "reference") checkComparison(one(comparisons, { id, before: "reference", after: provider }), early, end)
    }
    if (full) checkComparison(one(comparisons, { id, before: "single", after: "full" }), null, end)
    const kit = group.prefix !== "" || moves
    const referenceSamples = samples.filter(r => r.id === id && r.provider === "reference")
    for (const provider of (kit ? ["candidate", "kit"] : ["candidate"])) {
      const row = one(candidate, { id, provider })
      checkRun(row, end, false, moves, level0.candidate_sha256)
      checkComparison(row, null, end)
      assert.equal(row.window_entries, one(runs, { id, provider: "reference" }).window_entries)
      for (const [key, value] of Object.entries(withoutProvider(ref))) assert.equal(row[key], value, id + " " + key)
      assert.deepEqual([row.first_sample, row.different_samples, row.exact], ["-", "0", "true"])
      for (const sample of referenceSamples) expectedSamples.push({ ...sample, provider })
    }
    assert.deepEqual(outcomes[index], {
      id, result: ref.result, reference: ref.created, single: single.created,
      candidate: ref.created, candidate_exact: "true", kit: kit ? ref.created : "-",
      kit_exact: kit ? "true" : "-", all_retests_exact: "true"
    })
  }
  assert.equal(shifted, group.shifts)
  assert.equal(publicRows.length, expectedSamples.length)
  publicRows.forEach((row, i) => assert.deepEqual(row, expectedSamples[i]))
}

for (const [label, group] of Object.entries(groups)) {
  test("T22 " + label + " matches the measured construction sequence", () => validate(group, load(group)))
}

const negative = [
  ["calibration", "a missing scheduled check", d => { d.reference[50].check = "-" }],
  ["calibration", "a shortened travel observation", d => { one(d.runs, { id: "travel", provider: "reference" }).observed_views = "200" }],
  ["calibration", "a changed view despite a matching check", d => { d.candidate[0].first_view = "55" }],
  ["calibration", "a false equality claim for the original model", d => { one(d.comparisons, { id: "left", after: "single" }).first_state = "-" }],
  ["probes", "a changed order site", d => { d.inputs[0].requested_z = "125" }],
  ["probes", "an earlier resource withdrawal", d => { d["candidate-samples"][0].mass_usage = "1" }],
  ["probes", "a missing movement or economy sample", d => { d["candidate-samples"].pop() }],
  ["holdout", "using the old commander in the retest", d => { d.candidate[0].generated_model_sha256 = level0.sim6_sha256 }],
  ["holdout", "late generator creation", d => { one(d.candidate, { id: "testfour", provider: "kit" }).created = "59" }],
  ["holdout", "a missed public sample difference", d => { d.candidate[0].different_samples = "1" }]
]
for (const [label, reason, mutate] of negative) {
  test("T22 rejects " + reason, () => {
    const group = groups[label]
    const data = load(group)
    mutate(data)
    assert.throws(() => validate(group, data), assert.AssertionError)
  })
}
