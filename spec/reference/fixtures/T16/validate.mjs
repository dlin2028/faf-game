import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const here = import.meta.dirname
const fixtures = process.argv[2] || join(here, "..")
const cases = ["001", "002", "003", "004", "005", "006", "007"]
function table(name, folder = here) {
  const text = readFileSync(join(folder, name + ".tsv"), "utf8")
  const [header, ...lines] = text.trimEnd().split(/\r?\n/)
  const keys = header.split("\t")
  return lines.map(line => {
    const values = line.split("\t")
    assert.equal(values.length, keys.length, name)
    return Object.fromEntries(keys.map((key, i) => [key, values[i]]))
  })
}
const sum = values => values.reduce((n, v) => n + Number(v), 0)
const key = r => [r.model, r.selector].join("\t")
const call = r => [r.model, r.api, r.arg, r.rule, r.kind, r.selector].join("\t")
const counts = table("counts")
const targets = table("targets")
const requests = table("requests")
const queries = table("model-queries")
const recordings = table("recordings")
const actors = table("actors", join(fixtures, "T06"))
const earlier = new Map()
for (const test of ["T01", "T02", "T03", "T04", "T06", "T07", "T14", "T15"]) {
  const folder = test === "T15" ? join(here, "../T15") : join(fixtures, test)
  for (const row of table("model-queries", folder)) {
    if (row.kind === "string") earlier.set(key(row), row.index)
  }
}
const names = new Map(earlier)
const indices = new Map()
const operations = new Map()
for (const row of queries) {
  assert.equal(row.kind, "string")
  assert.match(row.selector, /^[\w .-]+$/)
  assert.match(row.model, /^\/(?:units|projectiles)\/\w+\/\w+\.scm$/)
  assert.match(row.tests, /^(?:00[1-7](?:,00[1-7])*|final[134])$/)
  assert.equal(row.tests, [...new Set(row.tests.split(","))].sort().join(","))
  assert(!operations.has(call(row)))
  operations.set(call(row), row)
  if (names.has(key(row))) assert.equal(row.index, names.get(key(row)))
  names.set(key(row), row.index)
  if (row.status === "hit") {
    assert.match(row.index, /^\d+$/)
    const slot = row.model + "\t" + row.index
    if (indices.has(slot)) assert.equal(indices.get(slot), row.selector)
    indices.set(slot, row.selector)
  } else {
    assert.equal(row.status, "miss")
    assert.equal(row.index, "-")
    assert(["test", "passenger"].includes(row.rule))
  }
}
assert.equal(queries.length, 1365)
assert.equal(queries.filter(r => r.status === "miss").length, 60)
assert.equal(names.size - earlier.size, 114)
const errors = requests.filter(r => r.prior === "error")
const passengers = requests.filter(r => r.prior === "miss")
assert.equal(requests.length, new Set(requests.map(call)).size)
assert.equal(errors.length, 30)
assert.equal(new Set(errors.map(key)).size, 29)
assert.equal(new Set(errors.map(r => r.model)).size, 25)
assert.equal(passengers.length, 17)
assert.equal(sum(passengers.map(r => r.calls)), 169)
assert.equal(sum(passengers.filter(r => r.index !== "-").map(r => r.calls)), 161)
assert.equal(sum(errors.map(r => r.calls)), 2453)
assert.equal(requests.length, errors.length + passengers.length)
for (const r of requests) {
  const actor = actors.filter(a => a.model === r.model)
  assert.equal(actor.length, 1)
  assert.equal(actor[0].unit, r.unit)
  assert.equal(r.reported, r.api === "cfunc_CreateSliderL" ? "-" : r.unit)
  if (r.prior === "error") {
    assert.equal(r.source, "late")
    assert.notEqual(r.index, "-")
  } else {
    assert.equal(r.api, "GetBestAttachPoint")
    assert.equal(r.selector, "AttachPoint")
  }
  assert.equal(sum(cases.map(t => r["prior_" + t])), Number(r.calls))
  assert.equal(sum(cases.map(t => r["ref_" + t])), Number(r.reference_calls))
  const evidence = r.source === "late" ? r : { ...r, api: "cfunc_EntityIsValidBoneL", arg: "2", rule: "test" }
  const query = operations.get(call(evidence))
  assert.equal(query.index, r.index)
  const observed = cases.filter(t => Number(r["ref_" + t]) > 0)
  if (r.source === "late") assert.equal(query.tests, observed.join(","))
  else {
    assert.equal(observed.length, 0)
    assert.equal(query.tests, r.source)
    assert.equal(actor[0].test, r.source)
  }
}
assert.deepEqual(recordings.map(r => r.test), cases)
for (const r of recordings) {
  assert.match(r.replay_sha256, /^[0-9a-f]{64}$/)
  for (const side of ["prior_", "ref_"]) {
    assert.equal(r[side + "plain_warnings"], r[side + "observer_warnings"])
    assert.equal(Number(r[side + "checks"]), Math.ceil(Number(r[side + "states"]) / 50))
  }
  assert.equal(Number(r.prior_named_errors), sum(errors.map(q => q["prior_" + r.test])))
  assert.equal(r.ref_named_errors, "0")
  assert.equal(r.prior_mismatches, "0")
}
const probes = queries.filter(r => r.tests.startsWith("final"))
assert.deepEqual(probes, table("control-queries"))
assert.equal(targets.length, 6)
assert.equal(probes.length, targets.length)
assert.deepEqual(counts, targets.map(({ test, unit, model }) => ({ test, unit, model, count: "1" })))
for (const t of targets) {
  const r = passengers.find(p => p.unit === t.unit)
  assert.deepEqual([r.model, r.source, r.selector, r.index], [t.model, t.test, t.selector, t.index])
  assert.equal(t.prior, "-")
}
for (const run of table("runs")) {
  assert.equal(run.states, "61")
  assert.equal(run.checks, "2")
  assert.equal(Number(run.slots), targets.filter(t => t.test === run.test).length)
}
console.log(JSON.stringify({ cases: recordings.length, queries: queries.length, errors: errors.length, passengers: passengers.length }))
