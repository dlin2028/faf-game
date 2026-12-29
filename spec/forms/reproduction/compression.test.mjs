import assert from 'node:assert/strict'
import {copyFileSync,mkdirSync,mkdtempDisposableSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {compressChanges} from '../editions.mjs'
import {overlay,readFormChanges} from '../../reproduction/assemble.mjs'

test('the two overlay readers switch to gzip at sim-93 and retain every member verbatim',async()=>{
  using tmp=mkdtempDisposableSync(join(tmpdir(),'forms-'))
  const forms=join(tmp.path,'forms')
  const file=(edition,ext='')=>join(forms,edition,'changes.jsonl'+ext)
  for(const edition of ['sim-92','sim-93','sim-94']) mkdirSync(join(forms,edition),{recursive:true})
  const reader=join(forms,'editions.mjs')
  copyFileSync(new URL('../editions.mjs',import.meta.url),reader)
  const {changesFor}=await import(pathToFileURL(reader))
  const mesh='{"path":"/units/a.scm","scale":[1,1,1],"detail":0,"joints":[],"parts":[]}\n'
  const clip='{"path":"/units/b.sca","duration":1,"frames":1,"tracks":[["axis",[[-0,1e-3,0,1,0,0,0]]]]}\n'
  const text=mesh+clip
  const packed=compressChanges(text)
  assert.deepEqual(packed,Buffer.concat([gzipSync(mesh,{level:6}),gzipSync(clip,{level:6})]))
  writeFileSync(file('sim-92'),text.replaceAll('\n','\r\n'))
  const baseMesh=mesh.replace('a.scm','c.scm').trimEnd()
  const baseClip=clip.replace('b.sca','d.sca').trimEnd()
  for(const edition of ['sim-92','sim-93','sim-94']) {
    if(edition!=='sim-92') writeFileSync(file(edition,'.gz'),packed)
    assert.equal(changesFor(edition),text)
    const changes=readFormChanges(tmp.path,edition)
    assert.deepEqual(overlay(baseMesh,baseClip,changes),[[mesh.trimEnd(),baseMesh],[clip.trimEnd(),baseClip]])
  }
  const damaged=Buffer.from(packed)
  damaged[damaged.length-8]^=1
  for(const bad of [damaged,packed.subarray(0,-1),gzipSync(text.trimEnd()),gzipSync(mesh+'\r\n'),
    gzipSync(Buffer.from([0xff,10]))]) {
    writeFileSync(file('sim-93','.gz'),bad)
    assert.throws(()=>changesFor('sim-93'))
    assert.throws(()=>readFormChanges(tmp.path,'sim-93'))
  }
})
