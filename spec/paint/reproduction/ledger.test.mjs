import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import {renderManifest} from './reproduce.mjs'

function pinned(path, digest) {
  const data=readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('\r\n','\n')
  assert.equal(createHash('sha256').update(data).digest('hex'),digest,path)
  return data
}

test('the independent renderer reproduces every registered image and the first complete table',async()=>{
  pinned('../images.tsv','e335520995c41e0ee5032d21a6d30ae7852d4bce35ce94ba54bc4d032cbe996b')
  const expected=pinned('results.tsv','30eb59c5634396c66e74eee8adc5b1b5c9a658b775215910d78516c2956f9929')
  const rows=expected.split('\n')
  const current=(await renderManifest()).split('\n')
  assert.equal(current.length,3537)
  assert.equal(current[0],'path\tbytes\tsha256')
  assert.equal(current.at(-1),'')
  for (const [i,row] of rows.entries()) assert.equal(current[i],row,'ledger row '+(i+1))
  assert.equal(current.slice(1,-1).reduce((n,line)=>n+Number(line.split('\t')[1]),0),851798599)
})
