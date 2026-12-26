import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyChanges,baseForms,changesBetween,edition} from '../spec/forms/editions.mjs'
import {assetText, clipRecord, recordsOfArt} from '../tools/forms.mjs'

test('design text round-trips binary32 values and signed zero without treating changed signs as a repeat',()=>{
  const delta = 1 / 2 ** 149
  const sample = t => [t<0.5 ? 0 : -0, delta,Math.PI,1,0,0,0]
  const entry = clipRecord('/a.sca',3,1,[{name:'Axis',sample}])
  const restored = JSON.parse(assetText(entry))
  const [[label,keys]]=restored.tracks
  assert.equal(label,'Axis')
  assert.deepEqual(keys[0].map(Math.fround),sample(0).map(Math.fround))
  assert.deepEqual(keys[1].map(Math.fround),sample(.5).map(Math.fround))
  assert.equal(keys[2],null)
  assert.match(assetText(entry),/\n$/)
  assert.throws(()=>assetText({x:[NaN]}),/finite/)
  assert.throws(()=>assetText({x:Infinity}),/finite/)
})

test('updates retain text and signed zero, reject crossed resources and cannot remove a design',()=>{
  const row = (path,scale='1') => '{"path":"'+path+'","scale":['+scale+',1,1],"detail":0,"joints":[],"parts":[]}\n'
  const clip = '{"path":"/a.sca","duration":1,"frames":2,"tracks":[]}\n'
  const current = {meshes:row('/b.scm'),clips:clip}
  const change = row('/a.scm')+row('/b.scm','-0')
  const later=applyChanges(current,change.replaceAll('\n','\r\n'))
  assert.equal(later.meshes,change)
  assert.equal(later.clips,clip)
  assert.equal(changesBetween(current,later),change)
  assert.throws(()=>changesBetween(later,current),/removed/)
  for(const bad of [row('/a.scm')+row('/a.scm'),row('/d.scm')+row('/c.scm'),
    row('/CON.scm'),row('/con.scm'),row('/../a.scm'),row('/a.sca'),row('/f.sca.scm/'),row('/c.scm').trimEnd(),
    row('/c.scm')+'\n',row('/b.scm'),clip.replace('.sca','.scm'),'{bad}\n']) {
    assert.throws(()=>applyChanges(current,bad),undefined,bad)
  }
  assert.equal(baseForms().meshes.trimEnd().split('\n').length,1434)
})

test('the authored shape and motion files are reproducible and cover the entire edition',()=>{
  const output = recordsOfArt()
  const parts = new Set()
  const approved = edition()
  for (const [file,total] of [['meshes',1436],['clips',266]]) {
    const expected = Buffer.from(approved[file])
    const data = Buffer.from(output[file])
    assert.equal(data.length,expected.length)
    assert.ok(data.equals(expected),file)
    const rows=output[file].trimEnd().split('\n').map(line=>JSON.parse(line))
    assert.equal(rows.length,total)
    const paths=rows.map(r=>r.path)
    assert.deepEqual(paths,[...new Set(paths)].sort())
    for(const row of rows) {
      if(file==='clips') {
        for(const [,keys] of row.tracks) {
          assert.equal(keys.length,row.frames)
          assert.ok(keys[0]?.length===7)
          assert.ok(keys.every(k=>k===null||k.length===7))
        }
      } else {
        assert.ok(row.scale.every(v=>v>0))
        assert.ok(row.parts.length>0)
        for(const [code] of row.parts)parts.add(code)
        for(const [i,[label,parent]] of row.joints.entries()) {
          assert.ok(label.length)
          assert.ok(i ? parent>=0&&parent<i : parent===-1)
        }
      }
    }
  }
  assert.deepEqual([...parts].sort(),['beam','block','panel','plate','round'])
})
