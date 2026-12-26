import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checksums} from './reproduce.mjs'

function input(name,pin) {
  const text=readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
  assert.equal(createHash('sha256').update(text).digest('hex'),pin,name)
  return text
}

test('the independent encoder reproduces all 1,700 sim-20 model and clip identities',()=>{
  const meshes=input('../meshes.jsonl','af812774da3ad0092e4342a05cd52e7e9dde61d93b62ad1fe5a5bdf62e0f4bbb')
  const clips=input('../clips.jsonl','60d338108deca4c4883d40526c3c70ccc62be91d7685792f06f2ebd1b5425bc3')
  const original=input('results.tsv','0b4d73cb8e3c863b39a288136c985662d4437499f9ff6f342d6488440ab49f69')
  const rows=text=>text.trimEnd().split('\n')
  const expected=rows(original),actual=rows(checksums(meshes,clips))
  assert.equal(expected.length,1701)
  assert.equal(actual.length,expected.length)
  for(const [i,row] of expected.entries())assert.equal(actual[i],row,'row '+i)
})
