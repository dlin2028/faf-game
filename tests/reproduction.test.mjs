import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {loadReconstruction, verifyReconstruction, compareFileSet} from '../tools/reconstruction.mjs'
import {sha256} from '../tools/files.mjs'

test('the native reproduction uses only pinned dependencies and independently constructed content',()=>{
  const {manifest,bytes,identity}=loadReconstruction()
  assert.equal(sha256(bytes),identity)
  assert.deepEqual(JSON.parse(bytes),manifest)
  assert.equal(manifest.scenarios.length,61)
  assert.equal(manifest.files.length,6467)
  const generated=manifest.files.filter(r=>r.source==='reproduction')
  assert.equal(generated.length,6276)
  assert.equal(generated.reduce((n,r)=>n+r.bytes,0),2664072457)
  assert.ok(generated.every(r=>r.path==='init.lua'||r.path.startsWith('content/')))
  assert.ok(generated.every(r=>!r.path.startsWith('content/field/')))
  assert.equal(manifest.files.reduce((n,r)=>n+r.bytes,0),3463862790)
})

test('the proposed input cannot supply its own expected digest, names or files',t=>{
  const dir=mkdtempSync(join(tmpdir(),'assembly-proof-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  writeFileSync(join(dir,'manifest.json'),'{}')
  assert.throws(()=>verifyReconstruction(dir),/manifest/i)
  const data=Buffer.from('one')
  mkdirSync(join(dir,'content'))
  writeFileSync(join(dir,'content','image.dds'),data)
  const rows=[{path:'content/image.dds',bytes:data.length,sha256:sha256(data)}]
  assert.throws(()=>compareFileSet(dir,rows),/unexpected/i)
  rows.push({path:'manifest.json',bytes:2,sha256:sha256('{}')})
  compareFileSet(dir,rows)
  assert.throws(()=>compareFileSet(dir,[...rows,rows[0]]),/duplicate/i)
  assert.throws(()=>compareFileSet(dir,[...rows,{path:'Content/IMAGE.dds'}]),/duplicate/i)
  assert.throws(()=>compareFileSet(dir,[...rows,{path:'content/../escape'}]),/invalid/i)
  assert.throws(()=>compareFileSet(dir,[...rows,{path:'wrong.dds'}]),/unexpected/i)
  writeFileSync(join(dir,'content','image.dds'),'two')
  assert.throws(()=>compareFileSet(dir,rows),/contents/i)
})
