import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { audit, records, sequence, virtual } from "./audit.mjs"

test("every final field in a table survives, including a legitimate empty value", () => {
  for (const end of ["","\n","\r\n"]) {
    assert.deepEqual(records("key\tvalue\tflag\nA\tB \t"+end),[{key:"A",value:"B ",flag:""}])
  }
  for (const invalid of ["id\tid\na\tb","x\ty\n1","x\ty\n1\t2\t3","x\ty\n1\t2\n\n"]) {
    assert.throws(() => records(invalid))
  }
})

test("a published-state trace must be contiguous and include the initial check", () => {
  const sample = records(readFileSync(new URL("fixtures/T01/samples.tsv",import.meta.url),"utf8"))
  const last = sample.length-1
  sequence(sample,last)
  for (const invalid of [[],sample.slice(1),sample.slice(0,last),sample.toReversed(),[sample[0],...sample.slice(0,last)]]) {
    assert.throws(() => sequence(invalid,last))
  }
  for (const [i,key,value] of [[0,"engine_checksum","-"],[49,"engine_checksum",sample[0].engine_checksum],[50,"engine_checksum","f".repeat(31)],[1,"published_state","missing"]]) {
    const copy = structuredClone(sample)
    copy[i][key] = value
    assert.throws(() => sequence(copy,last))
  }
})

test("virtual paths cannot escape or resolve to Windows aliases", () => {
  virtual("/textures/ui/test-name (1).dds")
  for (const bad of ["","/","/./hi","/../a","/x/..","/x//y","/x/aux.dds","/x/com1","/x/y.","/x/y ","/x\\y","x/y","//host/file","/c:/x","/a\tb"]) {
    assert.throws(() => virtual(bad),bad)
  }
})

test("the full handoff closes across the measured cases", () => {
  const report = audit()
  assert.equal(report.maps,54)
  assert.equal(report.actors,429)
  assert.equal(report.accepted,2773)
  assert.equal(report.trials,229)
})
