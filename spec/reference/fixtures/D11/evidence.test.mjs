import assert from 'node:assert/strict'
import test from 'node:test'
import {read,verify} from './evidence.mjs'

test('derive the D11 delta using only screened facts',()=>{
  assert.deepEqual(verify(),{seats:5,observations:47,additions:19,promotions:2,bytes:3160248})
  assert.deepEqual(verify(name=>read(name).replaceAll(/\r?\n/g,'\r\n')),verify())
})

function alter(name,from,to) {
  return file=>{
    const text=read(file).replaceAll('\r\n','\n')
    if (file!=='fixtures/D11/'+name+'.tsv') return text
    assert(text.includes(from),'test target missing')
    return text.replace(from,to)
  }
}

test('changing a role, event, winner or header rejects the delta',()=>{
  for (const [name,from,to,expected] of [
    ['captures','replay\thost','replay\tguest',/run identity/],
    ['captures','\t3984\t','\t3985\t',/counts/],
    ['measurements','env.scd','env.nx2',/provider/],
    ['measurements','\t1\t1\t0\t0\n','\t2\t0\t0\t0\n',/operation/],
    ['measurements','paint04_bmp','paint02_bmp',/winners/],
    ['measurements','/ui/common/','/ui/uef/',/winners/],
    ['measurements','2\t/units/urb5101/','1\t/units/urb5101/',/winners/],
    ['textures-promotions','\t1,2\n','\t1,1\n',/promotion/],
    ['textures-extra','\tload\t','\tstat\t',/strictly equal/],
    ['textures-extra','\t64\t64\t7\t','\t128\t128\t8\t',/layout/],
    ['textures-extra','\tDXT3\n','\tDXT5\n',/pin/],
    ['textures-extra','\t120\t180\t','\t180\t120\t',/pin/],
    ['textures-extra','\t120\t180\t','\t0120\t180\t',/invalid/],
  ]) assert.throws(()=>verify(alter(name,from,to)),expected)
})
