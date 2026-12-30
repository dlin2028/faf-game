import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'

const fixture=path=>new URL('../spec/reference/fixtures/'+path,import.meta.url)
const rows=path=>table(fixture(path+'.tsv'))
const coast='T478/reference/',yard='T479/reference/'
const totals=(items,fields)=>fields.split(' ').map(k=>items.reduce((sum,r)=>sum+Number(r[k]),0))
const trials=rows('T481/trials')
const installed=trials.filter(r=>r.edition==='sim-103')
const layer=trials.filter(r=>r.edition==='T481')

test('Screened coastal and shipyard handoffs retain their published hashes',()=>{
  for(const [dir,n] of [[coast,61],[yard,11],[yard+'products/',14]]){
    const files=rows(dir+'published')
    assert.equal(files.length,n)
    assert.equal(new Set(files.map(r=>r.file)).size,n)
    for(const r of files){
      assert.match(r.file,/^[A-Za-z0-9._-]+\.(?:tsv|md)$/)
      assert.equal(hash('sha256',readFileSync(fixture(dir+r.file))),r.publishedSHA256,r.file)
      if(r.file.endsWith('.tsv'))assert.equal(r.publishedSHA256,r.sourceSHA256)
    }
  }
})

test('All 44 recorded inputs bind the generated scenario, closed replay and sealed reference run',()=>{
  const jobs=['coastal','coastalTurn','coastalDeploy','industryYards'].flatMap(familyCases).map(r=>generate(r))
  const source=['w0','w1','deploy'].flatMap(name=>rows(coast+name+'-records')).concat(rows(yard+'native'))
  const records=new Map(source.map(r=>[r.id,r]))
  const runs=new Map(installed.map(r=>[r.case,r]))
  assert.deepEqual([jobs.length,source.length,records.size,installed.length,runs.size],[44,44,44,44,44])
  const seals=new Map(rows(yard+'pins').map(r=>[r.file,r.sha256]))
  for(const {job,script} of jobs){
    const r=records.get(job.id),run=runs.get(job.id)
    assert.equal(hash('sha256',script),r.scriptSHA256,job.id)
    assert.equal(run.scriptSHA256,r.scriptSHA256)
    assert.equal(run.replaySHA256,r.replaySHA256??r.nativeSHA256)
    assert.equal(run.manifestSHA256,r.manifestSHA256)
    if(r.nativeSHA256)assert.equal(seals.get(job.id+'/manifest.json'),r.manifestSHA256)
    assert.equal(run.states,r.states??r.writerStates)
    assert.equal(run.checks,r.checks??r.writerChecks)
    assert.equal(run.markers,r.events)
    assert.equal(run.layer,'-')
    assert.equal(run.live,'1')
    assert.equal(+run.stateDiff + +run.viewDiff + +run.entryDiff,0)
    assert(records.delete(job.id))
  }
  assert.equal(records.size,0)
})

test('A blocked direct order earns no shots and the deployed successor has one null return',()=>{
  const [failed]=rows(coast+'deploy-failed')
  const discarded=familyCases('coastalDiscarded').map(r=>generate(r))
  assert.equal(discarded.length,4)
  assert.equal(hash('sha256',discarded.find(r=>r.job.id===failed.case).script),failed.scriptSHA256)
  assert.deepEqual([failed.status,+failed.original,+failed.replacement,+failed.discardedOn,+failed.actualAttack],
    ['blocked',2,3,10,0])
  const recordings=installed.filter(r=>r.case.startsWith('fire-'))
  assert(!recordings.some(r=>r.case.includes('xrb2308')))
  assert.deepEqual(totals(recordings,'states checks stored entries markers ordered strict calls births intended points'),
    [7236,180,179,95752,8293,36,6,253,252,252,5628])
  assert.deepEqual(recordings.filter(r=>r.stored!==r.checks).map(r=>r.case),['fire-coast-east-uab2109-p'])
  const calls=['w0','w1','T480'].map(name=>rows(coast+name+'-calls'))
  assert.deepEqual(calls.map(a=>a.length),[119,96,38])
  assert(calls[2].every(r=>r.owner==='3' && r.sourceLayer==='Sub'))
  const empty=calls.flat().filter(r=>r.projectile==='-')
  assert.deepEqual(empty.map(r=>[r.id,+r.tick,r.flags]),[['xrb2309-west',196,'target,no-aim-slot,no-return']])
  for(const r of calls.flat().filter(r=>r.projectile!=='-')){
    assert.equal(r.birthXYZ_WXYZ.split(' ').slice(0,3).join(' '),r.requestedXYZ)
    assert.match(r.birthXYZ_WXYZ,/^[a-f0-9]{8}( [a-f0-9]{8}){6}$/)
    assert.match(r.velocityXYZ,/^[a-f0-9]{8}( [a-f0-9]{8}){2}$/)
  }
})

test('Two product actions recover 574 point readings on unchanged recordings without altering live state',()=>{
  const yards=installed.filter(r=>r.case.startsWith('industry-'))
  const points=rows('T481/points')
  assert.deepEqual([yards.length,layer.length],[8,8])
  for(const group of [yards,layer]){
    assert.deepEqual(totals(group,'states checks stored entries markers points live strict'),
      [2808,64,64,61040,131673,96057,8,0])
    for(const r of group){
      const samples=points.filter(p=>p.edition===r.edition && p.case===r.case)
      assert.deepEqual(totals(samples,'differences'),[+r.markerDiff])
    }
  }
  assert.deepEqual(totals(yards,'ordered markerDiff'),[6,574])
  assert.deepEqual(totals(layer,'ordered markerDiff'),[8,0])
  assert.deepEqual(yards.filter(r=>r.firstTick!=='-').map(r=>[r.case,+r.firstTick,r.stage,r.field,+r.markerDiff]),[
    ['industry-yards-aeon-p',14,'point','x',436],
    ['industry-yards-uef-p',135,'point','y',138]
  ])
  for(const r of layer){
    const base=yards.find(b=>b.case===r.case)
    assert.equal(r.layer,'04f9ec1a248c3c3b672be68143fdc7e95522427bb7e27562f993c5524c7b8a09')
    for(const k of ['scriptSHA256','replaySHA256','manifestSHA256','markers','points','states','checks','entries'])
      assert.equal(r[k],base[k])
  }
})
