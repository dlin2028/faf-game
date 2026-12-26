import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createHash } from "node:crypto"

const providers = ["reference", "empty", "group", "child", "both"]
const fields = ["root", "child1", "child2", "child3"]
const classes = {
  inventory: fields,
  offer: ["mass_offer", "energy_offer"],
  action: ["moving", "reclaiming"],
  credit: ["reclaimed_mass", "reclaimed_energy"],
  store: ["mass_store", "energy_store"]
}
const values = Object.values(classes).flat()
const eventFields = ["creates", "updates", "deletes", "erases"]
const text = name => readFileSync(new URL(name + ".tsv", import.meta.url), "utf8").replaceAll("\r\n", "\n")
const count = row => fields.reduce((n, field) => n + Number(row[field]), 0)
const names = ["trials", "products", "pins", "reference", "readers", "events", "entries", "activity", "comparison", "observations"]

function table(name) {
  const [head, ...lines] = text(name).trimEnd().split("\n")
  const keys = head.split("\t")
  assert.equal(keys.length, new Set(keys).size)
  const token = name === "products" ? /^[a-z0-9_./-]+$/ : /^[a-zA-Z0-9_+.-]+$/
  return lines.map(line => {
    const parts = line.split("\t")
    assert.equal(parts.length, keys.length)
    assert(parts.every(x => token.test(x)))
    return Object.fromEntries(keys.map((key, i) => [key, parts[i]]))
  })
}

const load = () => Object.fromEntries(names.map(k => [k, table(k)]))
function one(rows, id, provider) {
  const found = rows.filter(x => x.id === id && (!provider || x.provider === provider))
  assert.equal(found.length, 1, id + " " + provider)
  return found[0]
}
function checkInputs(data) {
  assert.equal(data.trials.length, 20)
  const ids = data.trials.map(x => x.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(data.pins.map(x => x.id), ids)
  assert.equal(new Set(data.pins.map(x => x.replay_sha256)).size, ids.length)
  assert.equal(data.trials.filter(t => t.stage === "early").length, 4)
  assert.deepEqual(data.trials.filter(t => t.stage === "reserved").map(t => t.id), ["dhold", "ohold"])
  assert.equal(data.products.length, 7)
  for (const family of ["d", "o"]) {
    const group = data.products.filter(x => x.family === family)
    assert.deepEqual(group.map(x => +x.expected_split_count), family === "d" ? [0, 4, 1] : [0, 1, 3, 4])
    for (const [index, x] of group.entries()) {
      assert.equal(+x.member, index)
      assert.match(x.blueprint, /^\/env\/evergreen\/props\/trees\/(groups\/)?[a-z0-9_]+_prop\.bp$/)
      assert.match(x.generated_sha256, /^[0-9a-f]{64}$/)
    }
  }
  for (const pin of data.pins) {
    assert.equal(pin.server_sha256, "d7ebf767c4ab903b487662f63e189365309813f57494b02aa9bf6df14c84396b")
    assert.equal(pin.reader_sha256, "4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284")
    assert.notEqual(pin.clean_sha256, pin.observer_sha256)
    for (const [name, value] of Object.entries(pin)) if (name !== "id") assert.match(value, /^[a-f0-9]{64}$/)
  }
  const expected = data.trials.reduce((n, t) => n + Number(t.stop) + 1, 0)
  assert.equal(data.reference.length, expected)
  for (const t of data.trials) {
    const chain = data.reference.filter(x => x.id === t.id)
    assert.equal(chain.length, +t.stop + 1)
    for (const [beat, x] of chain.entries()) {
      assert.equal(x.beat, String(beat))
      assert.match(x.state, /^[a-f0-9]{16}$/)
      assert.match(x.check, beat % 50 === 0 ? /^[a-f0-9]{32}$/ : /^-$/)
    }
    const early = t.stage === "early"
    assert.equal(t.create_tick, early ? "12" : "92")
    assert.equal(t.order_tick, early ? "40" : "120")
    if (["split", "absent", "quiet", "blast"].includes(t.action)) assert.equal(t.split_tick, early ? "20" : "100")
    else assert.equal(t.split_tick, "-")
    assert.equal(t.blast_tick, t.action === "blast" ? "110" : "-")
    assert.equal(t.site, t.stage === "reserved" ? "b" : "a")
    assert.equal(t.heading, t.stage === "reserved" ? "third" : t.id.endsWith("turn") ? "second" : "first")
  }
}

function expand(rows, t) {
  assert.equal(rows[0]?.tick, "10")
  const result = []
  for (const [i, row] of rows.entries()) {
    for (const name of fields) assert.match(row[name], /^\d+$/)
    for (const name of values) assert(Number.isFinite(+row[name]))
    assert(["0", "1"].includes(row.moving) && ["0", "1"].includes(row.reclaiming))
    const next = i + 1 < rows.length ? +rows[i + 1].tick : +t.stop + 1
    assert(+row.tick >= 10 && +row.tick < next && next <= +t.stop + 1)
    for (let tick = +row.tick; tick < next; tick++) result.push({ ...row, tick: String(tick) })
  }
  assert.equal(result.length, +t.stop - 9)
  return result
}
function checkActivity(t, samples, a) {
  const first = f => samples.find(f)?.tick ?? "-"
  const before = samples[+t.order_tick - 10]
  const initial = samples[+t.create_tick - 10]
  const final = samples.at(-1)
  assert.equal(a.initial_count, String(count(initial)))
  assert.equal(a.order_count, String(count(before)))
  assert.equal(a.remaining, String(count(final)))
  for (const key of ["mass", "energy"]) {
    assert.equal(a["initial_" + key + "_offer"], initial[key + "_offer"])
    assert.equal(a["order_" + key + "_offer"], before[key + "_offer"])
    assert.equal(a["reclaimed_" + key], final["reclaimed_" + key])
    assert.equal(a["final_" + key + "_store"], final[key + "_store"])
  }
  assert.equal(a.first_moving, first(row => row.moving === "1"))
  assert.equal(a.first_reclaim, first(row => row.reclaiming === "1"))
  assert.equal(a.first_empty, count(before) ? first(row => +row.tick >= +t.order_tick && count(row) === 0) : "-")
  assert.equal(a.first_credit, first(row => +row.reclaimed_mass > 0 || +row.reclaimed_energy > 0))
  const credits = samples.filter((row, i) => i && classes.credit.some(key => row[key] !== samples[i - 1][key]))
  assert.equal(a.last_credit, credits.at(-1)?.tick ?? "-")
  const control = ["passive", "quiet", "blast", "absent"].includes(t.action)
  const expected = control ? "control" : !+a.requests ? "notissued" : a.first_reclaim === "-" ? "notstarted" :
    a.first_credit === "-" ? "noaward" : +a.remaining ? "partial" : "cleared"
  assert.equal(a.result, expected)
  if (control) assert.equal(a.requests, "0")
  if (t.action === "split") assert.equal(a.requests, a.order_count)
  if (t.action === "single") assert.equal(a.requests, "1")
  if (t.action === "root") assert.equal(a.requests, t.stage === "early" ? "0" : "1")
}

function compareSamples(samples, base, c, requests) {
  const bad = new Set()
  for (const [kind, keys] of Object.entries(classes)) {
    const delta = samples.filter((row, i) => keys.some(key => row[key] !== base[i][key]))
    assert.equal(c["first_" + kind], delta[0]?.tick ?? "-")
    for (const row of delta) bad.add(+row.tick)
  }
  assert.equal(c.first_sample, bad.size ? String(Math.min(...bad)) : "-")
  assert.equal(+c.samples, bad.size)
  assert.equal(c.same_requests, String(requests))
  assert.equal(c.same_play, String(!bad.size && requests))
}

function checkTrace(t, r, c, events, entries) {
  const end = +t.stop
  assert.equal(+r.states, end + 1)
  assert.equal(r.views, r.states)
  assert.equal(+r.checks, Math.floor(end / 50) + 1)
  assert.equal(+r.observer_ticks, end - 9)
  assert.equal(r.registry, "5334")
  for (const key of ["states", "views", "checks", "entries"]) {
    assert.equal(r["observed_" + key], r[key])
    assert(Number.isSafeInteger(+c[key]) && +c[key] >= 0)
    if (key !== "entries") assert(+c[key] <= +r[key])
  }
  const expected = [...r.resolved].map((letter, i) => {
    if (letter === "-") return "-"
    const generated = r.provider === "both" || (i === 0 ? r.provider === "group" : r.provider === "child")
    return generated ? "G" : "R"
  })
  assert.equal(r.resolved, expected.join(""))
  assert.equal(r.resolved.length, t.family === "d" ? 3 : 4)
  assert.equal(r.active, String(r.resolved.includes("G")))
  assert.equal(r.resolved[0] !== "-", t.subject === "group")
  if (t.subject === "absent") assert.match(r.resolved, /^-+$/)
  assert.equal(r.exit, +r.native_mismatches ? "1" : "0")
  assert.equal(r.native_mismatches, c.checks)
  if (+c.checks) assert.equal(+c.first_check % 50, 0)
  for (const [type, first] of [["states", "state"], ["views", "view"], ["checks", "check"], ["entries", "entry"]]) {
    if (+c[type]) assert(+c["first_" + first] >= 0 && +c["first_" + first] <= end)
    else assert.equal(c["first_" + first], "-")
  }
  const exact = +c.states + +c.checks + +c.views + +c.entries === 0
  assert.equal(c.exact, String(exact))
  if (!r.resolved.includes("G")) {
    assert(exact)
    assert.equal(c.same_play, "true")
  }
  for (const name of eventFields) assert.equal(events.reduce((n, x) => n + Number(x[name]), 0), +r[name])
  for (const [i, event] of events.entries()) {
    assert(+event.beat > 0 && +event.beat <= end)
    if (i) assert(+event.beat > +events[i - 1].beat)
    assert(eventFields.some(k => +event[k] > 0))
  }
  assert.equal(new Set(entries.map(x => x.type)).size, entries.length)
  assert.equal(entries.reduce((n, e) => n + +e.changes, 0), +c.entries)
  for (const e of entries) {
    assert.match(e.type, /^[cuendx][0-9a-f]$/)
    assert(+e.first >= 0 && +e.first <= end)
    assert(+e.first_changes > 0 && +e.changes >= +e.first_changes)
  }
  if (entries.length) assert.equal(+c.first_entry, Math.min(...entries.map(e => +e.first)))
}

function verify(data) {
  checkInputs(data)
  const ids = new Set(data.trials.map(t => t.id))
  for (const name of ["events", "entries", "observations", "readers", "activity", "comparison"]) {
    assert(data[name].every(r => ids.has(r.id) && providers.includes(r.provider)))
  }
  const n = data.trials.length * providers.length
  for (const name of ["readers", "activity", "comparison"]) assert.equal(data[name].length, n)
  for (const t of data.trials) {
    const id = t.id
    const select = (key, p) => data[key].filter(x => x.id === id && x.provider === p)
    const ref = expand(select("observations", "reference"), t)
    const requested = one(data.activity, id, "reference").requests
    const modelRead = one(data.readers, id, "reference").resolved
    for (const provider of providers) {
      const r = one(data.readers, id, provider)
      const a = one(data.activity, id, provider)
      const c = one(data.comparison, id, provider)
      const o = expand(select("observations", provider), t)
      assert.equal(r.resolved.replaceAll("G", "R"), modelRead)
      checkTrace(t, r, c, select("events", provider), select("entries", provider))
      checkActivity(t, o, a)
      compareSamples(o, ref, c, a.requests === requested)
      if (t.subject === "absent") assert(o.every(row => count(row) === 0))
      if (t.split_tick !== "-" && t.subject === "group") {
        const expected = data.products.filter(x => x.family === t.family).map(x => +x.expected_split_count)
        const tick = o[t.split_tick - 10]
        assert.deepEqual(fields.map(k => +tick[k]), expected.concat(0).slice(0, 4))
      }
    }
  }
}

test("T28 reproduces the observation and trace comparisons", () => verify(load()))

test("Early disappearance alone does not establish reclaim", () => {
  const data = load()
  for (const arm of providers) {
    const early = one(data.activity, "earlydsplit", arm)
    const quiet = one(data.activity, "earlydquiet", arm)
    assert.equal(early.requests, "5")
    assert.equal(quiet.requests, "0")
    for (const x of [early, quiet]) assert.deepEqual([x.first_empty, x.first_credit, x.first_reclaim], ["53", "-", "-"])
    assert.equal(one(data.activity, "earlydroot", arm).result, "notissued")
    assert.equal(one(data.activity, "dsplit", arm).result, "cleared")
  }
})

test("Native checks, public timing and final payment remain separate", () => {
  const data = load()
  const lookup = (id, p) => one(data.comparison, id, p)
  assert.equal(lookup("earlydsplit", "group").exact, "false")
  assert.equal(lookup("earlydsplit", "group").first_check, "-")
  for (const p of ["group", "child", "both"]) {
    assert.equal(lookup("dsplit", p).first_check, "100")
    assert.equal(lookup("dsplit", p).same_play, "true")
    assert.equal(lookup("dturn", p).first_inventory, p === "child" ? "-" : "124")
    assert.equal(lookup("osplit", p).first_inventory, p === "child" ? "-" : "143")
  }
  for (const p of providers) {
    const group = ["group", "both"].includes(p)
    const d = one(data.activity, "dturn", p)
    assert.deepEqual([d.first_credit, d.last_credit], group ? ["126", "138"] : ["125", "137"])
    assert.deepEqual([d.reclaimed_mass, d.reclaimed_energy], ["15", "100"])
    const o = one(data.activity, "osplit", p)
    assert.deepEqual([o.first_moving, o.first_empty, o.last_credit], group ? ["-", "146", "147"] : ["145", "211", "212"])
    assert.deepEqual([o.reclaimed_mass, o.reclaimed_energy], ["12.8000011", "128"])
  }
})

for (const [label, mutate] of [
  ["a shortened native prefix", data => { data.readers[0].states = "1" }],
  ["a replay observer with missing entries", data => { data.readers[0].observed_entries = "1" }],
  ["a generated file in the empty control", data => { one(data.readers, "dsplit", "empty").resolved = "GRR" }],
  ["a missing scheduled check", data => { data.reference[50].check = "-" }],
  ["a false play match despite equal final credit", data => { one(data.comparison, "osplit", "group").same_play = "true" }],
  ["an altered aggregate offer", data => { one(data.activity, "dsplit", "child").order_mass_offer = "0" }],
  ["a missing prop event", data => { data.events.pop() }],
  ["a lost type difference", data => { data.entries.pop() }],
  ["invented resource credit", data => { data.observations[0].reclaimed_mass = "1" }],
  ["a missing reserved scene", data => { data.trials.pop() }]
]) {
  test("T28 rejects " + label, () => {
    const data = load()
    mutate(data)
    assert.throws(() => verify(data), assert.AssertionError)
  })
}

test("The group reproduces the combined public series across both families", () => {
  const data = load()
  const shifted = ["dturn", "osplit", "oturn", "dhold", "ohold"]
  for (const arm of providers) {
    const outcomes = data.comparison.filter(x => x.provider === arm)
    const changed = outcomes.filter(x => x.exact === "false")
    assert.equal(changed.length, ["reference", "empty"].includes(arm) ? 0 : 13)
    assert.equal(changed.filter(x => +x.checks).length, changed.length ? 10 : 0)
    assert.deepEqual(outcomes.filter(x => x.same_play === "false").map(x => x.id), ["group", "both"].includes(arm) ? shifted : [])
  }
  for (const t of data.trials) {
    const series = p => data.observations.filter(x => x.id === t.id && x.provider === p).map(({provider, ...sample}) => sample)
    assert.deepEqual(series("both"), series("group"))
    assert.deepEqual(series("reference"), series("child"))
    const child = data.entries.filter(x => x.id === t.id && x.provider === "child")
    if (child.length) {
      assert.equal(child.length, 1)
      assert.equal(child[0].type, "e2")
      assert.equal(child[0].changes, t.family === "d" ? "5" : "8")
    }
    const ref = one(data.activity, t.id, "reference")
    for (const provider of providers) {
      const row = one(data.activity, t.id, provider)
      for (const field of ["reclaimed_mass", "reclaimed_energy", "final_mass_store", "final_energy_store", "remaining"]) {
        assert.equal(row[field], ref[field])
      }
    }
  }
})
test("Reserved trials preserve credit totals but shift the final transfer", () => {
  const data = load()
  for (const [id, time, moved] of [["dhold", "251", "247"], ["ohold", "267", "256"]]) {
    for (const p of providers) {
      const a = one(data.activity, id, p)
      assert.deepEqual([a.first_moving, a.first_reclaim, a.first_credit], ["121", "232", "235"])
      assert.equal(a.last_credit, ["group", "both"].includes(p) ? moved : time)
    }
  }
})

const expected = {
  "trials": "c72b9c24d842b1753d933b3bc99c29fbd731956c6c568ee9499fe9df3ac00b99",
  "products": "7c66373fb865fbef36a2ecca1ab71c405533632bc374be94e1db27aa4ecbfae5",
  "pins": "db1c7931838e9544a54a4f1d79b00c0c48ce56198c7acb216086dedebcf4488f",
  "reference": "e675de3a50f2371f0bc96942a5ca018e44543abe730bf6ceb1edce460991b5b1",
  "observations": "519789ef8374e4ff897b20b2fcfc52d52996cc83867e477c8d4a2d4951255380"
}

test("T28 keeps the frozen protocol, synthetic inputs, baseline and measurement series", () => {
  for (const [name, expectedDigest] of Object.entries(expected)) {
    assert.equal(createHash("sha256").update(text(name)).digest("hex"), expectedDigest, name)
  }
})
