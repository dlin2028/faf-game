import test from 'node:test'
import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import {catalog, desktopArguments, applyChanges} from './desktop.mjs'

const digest=bytes=>hash('sha256',bytes)
test('the desktop retains the two earlier installation catalogs and the original default',()=>{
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

test('sim-31 independently pins all 39 changed files and differs from sim-30 only on the six controls',()=>{
  const current=catalog('sim-31')
  assert.equal(current.revision,'reproduction-sim-31')
  assert.equal(digest(JSON.stringify(current,null,2)+'\n'),'ec18a944ed557454f5b4c589e00d1e7c9ef07fa31bc0ddb9cdd6841966da8b46')
  const earlier=catalog('sim-30')
  const changed=[]
  assert.deepEqual(current.scenarios,earlier.scenarios)
  assert.equal(current.files.length,6467)
  assert.equal(current.files.filter(r=>r.reference==='spec/reproduction/sim-31-changes.tsv').length,39)
  for(const [i,row] of current.files.entries()){
    const old=earlier.files[i]
    assert.equal(row.path,old.path)
    if(row.source!=='reproduction')assert.deepEqual(row,old)
    else {
      assert.equal(row.revision,'reproduction-sim-31')
      assert.equal(row.bytes,old.bytes)
      if(row.sha256!==old.sha256)changed.push(row.path)
      if(row.sha256!==old.sha256 || old.reference==='spec/reproduction/sim-30-changes.tsv')
        assert.equal(row.reference,'spec/reproduction/sim-31-changes.tsv')
      else assert.equal(row.reference,old.reference)
    }
  }
  assert.deepEqual(changed,['uea0001','ueb0304','urb0304','urb4201','xrb2308','xsb2301']
    .map(id=>'content/units/'+id+'/'+id+'_lod0.scm'))
})

test('sim-32 pins all 41 changes from the baseline and seven meshes from sim-31',()=>{
  const result=catalog('sim-32'), prior=catalog('sim-31')
  assert.equal(result.revision,'reproduction-sim-32')
  assert.equal(digest(JSON.stringify(result,null,2)+'\n'),'1984460835dacc00bc022dc7b51fec3155dfab8aac5c47401c6e7c784db2d728')
  assert.deepEqual(result.scenarios,prior.scenarios)
  assert.equal(result.files.length,6467)
  const deltas=[]
  const source='spec/reproduction/sim-32-changes.tsv'
  assert.equal(result.files.filter(row=>row.reference===source).length,41)
  for(const [i,row] of result.files.entries()){
    const old=prior.files[i]
    assert.equal(row.path,old.path)
    if(row.source!=='reproduction')assert.deepEqual(row,old)
    else{
      assert.equal(row.revision,result.revision)
      const changed=row.sha256!==old.sha256
      if(changed)deltas.push([row.path,row.bytes-old.bytes])
      else assert.equal(row.bytes,old.bytes)
      assert.equal(row.reference,changed||old.reference==='spec/reproduction/sim-31-changes.tsv'?source:old.reference)
    }
  }
  const expected=[
    ['uaa0203',0,12],['uaa0310',0,0],['ues0202',0,20],['ura0104',0,4],
    ['ura0104',1,-16],['urs0201',0,8],['xsl0303',0,8]
  ]
  assert.deepEqual(deltas,expected.map(([id,lod,change])=>['content/units/'+id+'/'+id+'_lod'+lod+'.scm',change]))
})

test('desktop and LAN take the edition only before the mode',()=>{
  for(const mode of ['list','install','check','play','watch','control','inspect','host','join']){
    const args=[mode,'folder']
    assert.deepEqual(desktopArguments(args),{edition:'sim-24',mode,args:['folder']})
    for(const edition of ['sim-24','sim-30','sim-31','sim-32','sim-33','sim-34','sim-35','sim-36','sim-37','sim-38','sim-39','sim-40','sim-41','sim-42','sim-43','sim-44','sim-45','sim-46','sim-47','sim-48','sim-49','sim-50','sim-51','sim-52','sim-53','sim-54','sim-55','sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132']){
      assert.deepEqual(desktopArguments(['--edition',edition,...args]),{edition,mode,args:['folder']})
    }
    assert.throws(()=>desktopArguments([...args,'--edition','sim-30']))
  }
  for(const invalid of [[],['--edition'],['--edition','sim-30'],['--edition','sim-30','--edition','sim-24','play']])
    assert.throws(()=>desktopArguments(invalid))
  for(const edition of [null,30,'30','sim-024','sim-25','sim-29','sim-133','latest','../../sim-30']){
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
