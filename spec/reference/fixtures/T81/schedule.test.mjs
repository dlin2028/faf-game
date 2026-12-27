import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {seriesPlan} from '../T52/verify.mjs'

test('the sim-31 and sim-32 comparisons use all 54 original full-capacity cases and the immediate predecessor',()=>{
  const base=seriesPlan(30)
  for(const series of [31,32]){
    const current=seriesPlan(series)
    assert.deepEqual(current,{prior:series-1,schedule:base.schedule})
    const url=new URL('../../../forms/sim-'+series+'/edition.json',import.meta.url)
    const {manifest_sha256}=JSON.parse(readFileSync(url))
    assert.equal(manifest_sha256,series===31?
      'dbc98c041dc17fca719889d3259f04a617d1b89624782fc21edf2c8a38e2b394':
      'fba9e657ec7fce9dea6090e2c0d5abfc583d66950f7cc65c2dc1132f5e619c8e')
  }
  for(const bad of [33,31.5,'31','32',undefined,null])assert.throws(()=>seriesPlan(bad))
})
