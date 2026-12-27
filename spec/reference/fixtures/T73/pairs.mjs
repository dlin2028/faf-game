import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

export function* pairs(project, ordinary, gated) {
  const groups = JSON.parse(read(join(project,'spec/reference/fixtures/T52/batches.json')))
  const catalog = read(join(project,'spec/atlas/catalog.tsv'),'utf8').trimEnd().split(/\r?\n/).slice(1)
  assert.equal(groups.length,8)
  assert.deepEqual(groups.flat().sort((a,b) => a-b),Array.from({length:54},(_,i)=>i+1))
  for (const [group,fields] of groups.entries()) {
    for (const [slot,field] of fields.entries()) {
      const [label,,id,,,seats] = catalog[field-1].split('\t')
      assert.equal(label,'A'+String(field).padStart(2,'0'))
      const map = '/maps/'+id+'.v0001/'+id+'.scmap'
      const dirs = [ordinary,gated].map(root => join(root,'batch'+(group+1),String(slot+1).padStart(3,'0')))
      const live = dirs.map(root => JSON.parse(read(join(root,'server/result.json'))))
      for (const result of live) {
        assert.equal(result.map,map)
        assert.equal(result.players.length,Number(seats))
      }
      yield {label,dirs,live}
    }
  }
}
