import {test} from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pins } from './units.mjs'

const {receipts,denials,probes}=JSON.parse(readFileSync(join(import.meta.dirname,'receipts.json'),'utf8'))
const arms=['S','R','RP']
const by=id=>receipts.find(r=>r.id===id)
const withoutProbe=receipt=>Object.fromEntries(Object.entries(receipt.units).filter(([name])=>!name.startsWith('probe-')))
const names=object=>Object.keys(object).sort()

test('three staged binary identities and four probes are distinct and share a baseline',()=>{
  assert.equal(receipts.length,7)
  assert.equal(new Set(receipts.map(r=>r.binary)).size,7)
  for(const r of receipts) {
    assert.equal(r.base,'b7e8f3916dda4fdf76430714babde5220ff4a12a96ffb0e8573bb4bbe3912841')
    assert.equal(r.objects,'74316af2a1c09ddd916713185abe6834c55e489ec3dc3ac05173b54db0e8faee')
    assert.match(r.binary,/^[a-f0-9]{64}$/)
    assert(r.dlls.includes('kernel32.dll'))
    assert(!r.dlls.some(name=>/d3d|user32|dsound|xaudio|gdi32/.test(name)))
  }
})
test('each arm adds only the documented units and preserves previous units',()=>{
  const s=by('S'),r=by('R'),rp=by('RP')
  assert.deepEqual([s.names,r.names,rp.names],[877,883,884])
  assert.deepEqual(names(s.units),['StartupHelpers.cpp'])
  assert.deepEqual(names(r.units),Object.keys(pins).filter(file=>!file.endsWith('StartupClientHelpers.cpp'))
    .map(file=>file.split('/').at(-1)).sort())
  assert.deepEqual(names(rp.units),[...names(r.units),'StartupClientHelpers.cpp'].sort())
  for(const [name,digest] of Object.entries(s.units))assert.equal(r.units[name],digest)
  for(const [name,digest] of Object.entries(r.units))assert.equal(rp.units[name],digest)
  for(const arm of arms)assert.deepEqual(withoutProbe(by('probe-'+arm)),by(arm).units)
  assert.deepEqual(withoutProbe(by('probe-GPU')),r.units)
})
test('each reader preserves the 19 L22 preflight refusals and its own expected probe outcome',()=>{
  assert.deepEqual(denials,arms.map(id=>({id,tests:19,matchingL22:true})))
  for(const [i,id] of [...arms,'GPU'].entries()) {
    assert.deepEqual(probes[i],{
      id:'probe-'+id,status:id==='GPU'?73:0,emptyProfile:true,realFactory:id!=='S',
      syntheticMap:id!=='S',getterLookups:id==='RP'?2:0,unsupportedDeviceRefused:id==='GPU'
    })
  }
})
