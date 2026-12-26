import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const here = import.meta.dirname
const fixtures = process.argv[2] || join(here, "..")
function table(path, columns) {
  const [head, ...lines] = readFileSync(path, "utf8").trimEnd().split(/\r?\n/)
  if (columns) assert.equal(head, columns.replaceAll(" ", "\t"))
  return lines.map(line => {
    const row = line.split("\t")
    assert.equal(row.length, head.split("\t").length, path)
    return row
  })
}

const expected = table(join(fixtures, "T06", "actors.tsv")).map(r => [r[0], r[4], r.at(-1)])
const commanders = table(join(fixtures, "T14", "targets.tsv")).filter(r => r[2] === "target")
const counts = table(join(here, "counts.tsv"), "test unit model count")
const slots = table(join(here, "targets.tsv"), "test unit model order selector index prior")
const queries = table(join(here, "model-queries.tsv"), "model api arg rule kind selector index status tests")
const runs = table(join(here, "runs.tsv"), "test units slots states checks first_state_difference first_check_difference")
assert.deepEqual(counts.map(r => r.slice(0, 3)), expected)
assert.equal(counts.length, 429)
assert.equal(counts.filter(r => r[3] === "0").length, 257)
const unique = new Set()
const missing = new Set()
const values = new Map()
let next = 0
for (const [test, unit, model, count] of counts) {
  assert.match(count, /^\d+$/)
  for (let n = 1; n <= Number(count); n++) {
    const row = slots[next++]
    assert.deepEqual(row.slice(0, 4), [test, unit, model, String(n)])
    const [, , , , selector, index, prior] = row
    assert.match(selector, /^[\w .-]+$/)
    assert.match(index, /^(?:-|\d+)$/)
    assert(prior === "-" || prior === index)
    const key = model + "\t" + selector
    if (values.has(key)) assert.deepEqual(values.get(key), [index, prior])
    values.set(key, [index, prior])
    if (index !== prior) missing.add(key)
    unique.add([model, "cfunc_EntityIsValidBoneL", "2", "test", "string", selector, index, index === "-" ? "miss" : "hit", test].join("\t"))
  }
}
assert.equal(next, slots.length)
assert.deepEqual(queries.map(r => r.join("\t")), [...unique].sort())
assert.deepEqual(slots.filter(r => r[1].endsWith("0001")).map(r => [r[1], ...r.slice(3)]),
  commanders.map(r => [r[1], ...r.slice(3)]))
assert.deepEqual(slots.filter(r => r[5] === "-").map(r => [r[1], r[4]]),
  [["ues0201", "UES0202"], ["ues0401", "Attachpoint09"], ["urb0303", "B29"], ["xsl0001", "Head"]])
assert.deepEqual(slots.filter(r => r[1] === "urb0201" && r[4] === "B15").map(r => r[3]), ["3", "4"])
assert.deepEqual([slots.length, queries.length, missing.size, slots.filter(r => r[5] !== r[6]).length], [611, 584, 86, 99])
assert.deepEqual(runs.map(r => r[0]), ["final1", "final2", "final3", "final4"])
for (const [test, units, targets, states, checks, firstState, firstCheck] of runs) {
  assert.equal(Number(units), counts.filter(r => r[0] === test).length)
  assert.equal(Number(targets), slots.filter(r => r[0] === test).length)
  assert.deepEqual([states, checks, firstState, firstCheck], ["61", "2", test === "final3" ? "1" : "5", "50"])
}
console.log(JSON.stringify({ units: counts.length, targets: slots.length, queries: unique.size, missing: missing.size }))
