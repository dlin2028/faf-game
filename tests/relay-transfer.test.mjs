import test from 'node:test'
import assert from 'node:assert/strict'
import { relayPair } from '../tools/evidence.mjs'
import { table } from '../tools/differential/tables.mjs'

const data=name=>table(new URL('../spec/reference/fixtures/T459/'+name+'.tsv',import.meta.url))

test('Each local reader verifies the other recording without replacing the source identity',()=>{
  const rows=data('relay')
  assert.equal(rows.length,5)
  const native=rows.filter(r=>r.writer===r.reader && r.lead==='default')
  assert.deepEqual(native.map(r=>r.writer).sort(),['100','99'])
  assert.equal(new Set(native.map(r=>r.replaySHA256)).size,2)
  for(const self of native){
    const other=rows.find(r=>r.writer===self.writer&&r.reader!==r.writer)
    const {other:pin,target}=relayPair(self.sourceManifest)
    assert.equal(other.targetManifest,pin)
    assert.equal('sim-'+other.reader,target)
    assert.equal(self.strict,'1')
    assert.deepEqual(other,{...self,reader:other.reader,targetManifest:pin})
    assert.deepEqual([+self.states,+self.lastBeat,+self.checks,+self.stored,+self.advances,+self.commands],
      [6428,6427,129,129,6440,0])
    assert.deepEqual([self.army2Defeat,self.army1Victory],['6345','6397'])
  }
})

test('Short timing, historical mismatch and absent installed recordings remain distinct',()=>{
  const [short]=data('relay').filter(r=>r.strict==='0')
  assert.equal(short.lead,'0')
  assert.equal(+short.advances,+short.lastBeat)
  const old=data('historical')
  assert.equal(old.length,2)
  assert.equal(new Set(old.map(x=>x.replaySHA256)).size,1)
  for(const r of old){
    assert.deepEqual([+r.checks,+r.unequal,+r.firstCheck,+r.results,r.end],[48,46,100,0,'-'])
    assert.notEqual(r.stored,r.computed)
  }
  const missing=data('../T456/identities')
  assert.deepEqual(missing.map(x=>x.availability),['not-located','not-located'])
  assert.equal(new Set(missing.map(r=>r.nativeSHA256)).size,2)
})
