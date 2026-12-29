import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checksums} from './reproduce.mjs'
import {changesFor,edition} from '../editions.mjs'

const input=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
const lines=text=>text.trimEnd().split('\n').slice(1)
const baseTsv=input('results.tsv')
const byPath=row=>row.split('\t')[0]
const base=new Map(lines(baseTsv).map(row=>[byPath(row),row]))
const entries=readdirSync(new URL('../',import.meta.url)).filter(name=>/^sim-\d+$/.test(name))
assert(entries.includes(input('../current.txt').trimEnd()))
for(const name of entries) {
  test('independent encoding of all '+name+' designs gives the recorded files',()=>{
    const record=file=>input('../'+name+'/'+file)
    const report=JSON.parse(record('edition.json'))
    const rows=lines(record('results.tsv'))
    assert.equal(rows.length,report.altered)
    const changes=new Set(changesFor(name).trimEnd().split('\n').map(s=>JSON.parse(s).path))
    const expected=new Map(base)
    for(const row of rows) {
      const path=byPath(row)
      assert(changes.delete(path),path)
      assert.notEqual(expected.get(path),row,path)
      expected.set(path,row)
    }
    const {meshes,clips}=edition(name)
    const all=checksums(meshes,clips)
    assert.equal(createHash('sha256').update(all).digest('hex'),report.results_sha256)
    assert.equal(expected.size,report.matched)
    let bytes=0
    for(const row of lines(all)) {
      assert.equal(expected.get(byPath(row)),row,byPath(row))
      expected.delete(byPath(row))
      bytes+=Number(row.split('\t')[1])
    }
    assert.equal(expected.size,0)
    assert.equal(bytes,report.bytes)
  })
}
