import assert from 'node:assert/strict'
import test from 'node:test'
import {hash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {compile,digest,fromTables,readReference,validate} from '../spec/inventory/catalog.mjs'
import {profile,selection} from '../spec/inventory/edition.mjs'
import {Raster,parseInventory} from '../spec/paint/reproduction/reproduce.mjs'
import {checkD11} from '../spec/paint/d11/check/check-d11.mjs'
import {draw} from '../spec/paint/d11/tidewatch.mjs'
import {reference,requiredContent,selectedTextures} from '../tools/runtime.mjs'
import {check} from '../tools/desktop-textures.mjs'
import {generators} from '../tools/package.mjs'
import {parseArgs,runReproductionPlan} from '../tools/trial.mjs'
import {reproductionArgs} from '../tools/reproduction-trial.mjs'
import {textureInventory} from '../generators/textures.mjs'
import {dds} from '../generators/texture/dds.mjs'
import {paint,Raster as Production} from '../generators/texture/paint.mjs'

const read = readReference()
const extra = read('fixtures/D11/textures-extra.tsv')
const promotions = read('fixtures/D11/textures-promotions.tsv')
const source = file=>readFileSync(new URL('../spec/paint/'+file,import.meta.url),'utf8')
const ledger = source('d11/images.tsv').replace(/^vpath\t/,'path\t')
const ids = selectedTextures('sim-33')
const prior = selectedTextures('sim-32')

test('both opt-in editions retain D11 and preserve the production default',async()=>{
  assert.deepEqual(selection([]),{edition:'sim-32',args:[]})
  assert.deepEqual(selection(['--edition','sim-33','verify','test']),{edition:'sim-33',args:['verify','test']})
  for(const args of [['--edition'],['--edition','sim-133'],['verify','--edition','sim-33'],
    ['--edition','sim-33','--edition','sim-33']]) assert.throws(()=>selection(args))
  await assert.rejects(generators('sim-133'))
  assert.deepEqual(ids,[...prior,'D11'])
  assert.deepEqual(selectedTextures('sim-34'),ids)
  assert.deepEqual(selection(['--edition','sim-34','build','test']),{edition:'sim-34',args:['build','test']})
  const parent = await generators()
  const recipe = await generators('sim-33')
  assert.equal(recipe.edition,'sim-33')
  assert.equal(parent.edition,'sim-32')
  assert.deepEqual(parent.scenarios,recipe.scenarios)
  const old = requiredContent(parent.scenarios)
  const full = requiredContent(recipe.scenarios,recipe.edition)
  const next = await generators('sim-34')
  assert.equal(next.edition,'sim-34')
  assert.deepEqual(next.scenarios,recipe.scenarios)
  assert.deepEqual(requiredContent(next.scenarios,next.edition),full)
  const newPaths = ledger.trimEnd().split('\n').slice(1).map(v=>'content'+v.split('\t')[0])
  assert.deepEqual([...full.keys()].filter(p=>!old.has(p)).sort(),newPaths)
  for(const [name,row] of old) assert.deepEqual(full.get(name),row,name)
})

test('sim-33 pins the four reviewed tables without changing sim-32',()=>{
  const a = compile(), b = compile(undefined,'sim-33')
  assert.equal(digest(a),'52e35fa015990be068870171e4da94f1d7d67d07afcc87a22b121891759f4f62')
  assert.equal(digest(b),profile('sim-33').sha256)
  assert.throws(()=>validate(a,'sim-33'),/totals/)
  assert.throws(()=>validate(b,'sim-32'),/totals/)
  assert.deepEqual(a.retained,b.retained)
  const selected = v=>!v.observed?.includes('D11')
  const older = new Set(a.files.map(r=>r.vpath))
  const additions = b.files.filter(r=>!older.has(r.vpath))
  const changed = b.files.filter(r=>older.has(r.vpath)&&!selected(r))
  assert.equal(additions.length,19)
  assert(additions.every(r=>r.source==='fixtures/D11/textures-extra.tsv'&&r.role==='load'))
  assert.deepEqual(changed.map(r=>r.vpath),promotions.trimEnd().split('\n').slice(1).map(l=>l.split('\t')[0]))
  assert(changed.every(r=>r.role==='load'&&r.promotion==='fixtures/D11/textures-promotions.tsv'&&
    r.source==='texture-dimensions.tsv'&&r.loads.includes('D11/1')&&r.loads.includes('D11/2')))
  const modified = new Set(changed.map(r=>r.vpath))
  assert.deepEqual(b.files.filter(selected),a.files.filter(r=>!modified.has(r.vpath)))
  for(const name of ['captures','measurements','textures-extra','textures-promotions']) {
    const original=read('fixtures/D11/'+name+'.tsv')
    const broken=file=>file==='fixtures/D11/'+name+'.tsv'?original+'\n':read(file)
    assert.throws(()=>fromTables(broken,'sim-33'),/unreviewed D11/)
  }
})

test('all original paths, roles and dimensions must survive inventory agreement',()=>{
  const a = textureInventory(reference,prior)
  const rows = textureInventory(reference,ids)
  check(rows)
  assert.equal(a.size,3535)
  assert.equal(rows.size,3554)
  const p = '/units/urb5101/urb5101_albedo.dds'
  const restored = new Map(rows).set(p,a.get(p))
  assert.throws(()=>check(restored),/disagrees/)
  const removed = new Map(rows)
  removed.delete(p)
  assert.throws(()=>check(removed),/count/)
  const pinned = new Map([
    [p,'10d304773ef59ed59444dcaa2494eb3cd5ca5af233b90e12599471fda947191f'],
    ['/units/urb5101/urb5101_normalsts.dds','f5890d9a1f59b2efbf970385e752b38eab8076d5d69e34511562f10bd1b8834b'],
  ])
  for(const [key,old] of a) {
    const current=rows.get(key)
    if(!pinned.has(key)) assert.deepEqual(current,old)
    else {
      assert.equal(old.role,'stat')
      assert.deepEqual(current,{...old,role:'load'})
      for(const image of [old,current])
        assert.equal(hash('sha256',dds(image,paint(image))),pinned.get(key))
    }
  }
})

test('independent D11 decoder checks the 19 production images and all 72 levels',()=>{
  const inventory = parseInventory(source('images.tsv'))
  const rows = textureInventory(reference,ids)
  const seen = new Set()
  function readDDS(path) {
    assert(!seen.has(path))
    seen.add(path)
    const row=rows.get(path)
    return dds(row,draw(row,Production))
  }
  const r = checkD11({extra,promotions,inventory,draw,Raster,readDDS,ledger})
  assert.deepEqual([r.files,r.bytes,r.levels],[19,3160248,72])
  assert.deepEqual([...seen].sort(),[...rows.values()].filter(r=>r.source==='fixtures/D11/textures-extra.tsv')
    .map(r=>r.path).sort())
})

test('a production selection cannot silently request a historical reconstruction',async()=>{
  const base=['installed','fresh','--lead-ms','0','--outcomes']
  const defaults=parseArgs(base)
  assert.deepEqual(reproductionArgs(base),defaults)
  assert(!('edition' in defaults))
  for(const edition of ['sim-32','sim-33','sim-34','sim-35','sim-36','sim-37','sim-38','sim-39','sim-40','sim-41','sim-42','sim-43','sim-44','sim-45','sim-46','sim-47','sim-48','sim-49','sim-50','sim-51','sim-52','sim-53','sim-54','sim-55','sim-56','sim-57','sim-58','sim-59','sim-60','sim-61','sim-62','sim-63','sim-64','sim-65','sim-66','sim-67','sim-68','sim-69','sim-70','sim-71','sim-72','sim-73','sim-74','sim-75','sim-76','sim-77','sim-78','sim-79','sim-80','sim-81','sim-82','sim-83','sim-84','sim-85','sim-86','sim-87','sim-88','sim-89','sim-90','sim-91','sim-92','sim-93','sim-94','sim-95','sim-96','sim-97','sim-98','sim-99','sim-100','sim-101','sim-102','sim-103','sim-104','sim-105','sim-106','sim-107','sim-108','sim-109','sim-110','sim-111','sim-112','sim-113','sim-114','sim-115','sim-116','sim-117','sim-118','sim-119','sim-120','sim-121','sim-122','sim-123','sim-124','sim-125','sim-126','sim-127','sim-128','sim-129','sim-130','sim-131','sim-132']) {
    const args=['--edition',edition,...base]
    const selected=parseArgs(args)
    assert.deepEqual(selected,{...defaults,edition})
    assert.throws(()=>reproductionArgs(args),/sim-24/)
    await assert.rejects(runReproductionPlan(selected),/sim-24/)
    assert.throws(()=>parseArgs([...base,'--edition',edition]))
    assert.throws(()=>parseArgs(['--edition',edition,...args]))
  }
  assert.throws(()=>parseArgs(['--edition','sim-133',...base]))
  assert.throws(()=>reproductionArgs(['--edition','sim-24',...base]),/sim-24/)
})
