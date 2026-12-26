import test from 'node:test'
import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import {catalog, desktopArguments, applyChanges} from './desktop.mjs'

const digest=bytes=>hash('sha256',bytes)
test('the desktop selects the two reviewed installation catalogs without changing the default',()=>{
  const old=catalog()
  assert.deepEqual(catalog('sim-24'),old)
  const current=catalog('sim-30')
  assert.equal(current.revision,'reproduction-sim-30')
  assert.equal(current.files.length,6467)
  assert.deepEqual(current.scenarios,old.scenarios)
  assert.equal(current.files.reduce((n,r)=>n+r.bytes,0),3463870282)
  const changed=[]
  for(const [i,row] of current.files.entries()){
    const prior=old.files[i]
    if(row.source!=='reproduction'){
      assert.deepEqual(row,prior)
      continue
    }
    assert.equal(row.path,prior.path)
    assert.equal(row.revision,current.revision)
    if(row.sha256===prior.sha256)assert.deepEqual({...row,revision:prior.revision},prior)
    else{
      assert.equal(row.reference,'spec/reproduction/sim-30-changes.tsv')
      changed.push(row)
    }
  }
  assert.equal(changed.length,33)
  assert.equal(digest(JSON.stringify(current,null,2)+'\n'),'17bfb662ec78f72ffba6d44b456e3c2b1954a0d6bb11bcc6a7ba04c1d8defe06')
})

test('desktop and LAN take the edition only before the mode',()=>{
  for(const mode of ['list','install','check','play','watch','control','inspect','host','join']){
    const args=[mode,'folder']
    assert.deepEqual(desktopArguments(args),{edition:'sim-24',mode,args:['folder']})
    for(const edition of ['sim-24','sim-30']){
      assert.deepEqual(desktopArguments(['--edition',edition,...args]),{edition,mode,args:['folder']})
    }
    assert.throws(()=>desktopArguments([...args,'--edition','sim-30']))
  }
  for(const invalid of [[],['--edition'],['--edition','sim-30'],['--edition','sim-30','--edition','sim-24','play']])
    assert.throws(()=>desktopArguments(invalid))
  for(const edition of [null,30,'30','sim-024','sim-25','sim-29','latest','../../sim-30']){
    assert.throws(()=>desktopArguments(['--edition',edition,'play']))
    assert.throws(()=>catalog(edition))
  }
})

test('a change table can only replace unique existing entries in increasing order',()=>{
  const pair=path=>({path,bytes:'4',sha256:'a'.repeat(64)})
  const change=path=>({...pair(path),sha256:'b'.repeat(64)})
  const base=[pair('a'),pair('b'),pair('c')]
  assert.deepEqual(applyChanges(base,[change('a'),change('c')]),[change('a'),pair('b'),change('c')])
  for(const invalid of [[change('a'),change('a')],[change('b'),change('a')],[change('d')],[pair('a')]])
    assert.throws(()=>applyChanges(base,invalid))
  assert.deepEqual(base,['a','b','c'].map(pair))
})
