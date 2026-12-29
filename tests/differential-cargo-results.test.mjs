import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { familyCases, generate } from '../tools/differential/cases.mjs'
import { decode, table } from './helpers/weapon-models.mjs'
import { join, rotate } from '../spec/v2/evaluate.mjs'

const load=name=>table('T422/'+name)
const sources=['pilot','two','three','land','seek']
const proof=load('sim-96')

test('Each T422 variant uses its sealed neutral pair and the same replay across all interventions',()=>{
  const names=['cargoPilot','cargoScout2','cargoScout3','cargoLand','cargoLandScout']
  const pins=Map.groupBy(load('layers'),r=>r.arm)
  for(const [pin,set]of pins){
    const triples=set.map(r=>[r.path,+r.bytes,r.sha256]).sort()
    assert.equal(hash('sha256',JSON.stringify(triples)+'\n'),pin)
  }
  for(const {path,rows,sha256} of load('index')){
    const url=new URL('../spec/reference/fixtures/T422/'+path,import.meta.url)
    const text=readFileSync(url,'utf8').replaceAll('\r\n','\n')
    assert.equal(hash('sha256',text),sha256)
    assert.equal(text.trimEnd().split('\n').length-1,+rows)
  }
  for(const [i,name] of names.entries()){
    const src=sources[i]+'/'
    const jobs=familyCases(name).map(o=>generate(o).job)
    const native=load(src+'native'),pairs=load(src+'paired')
    assert.equal(jobs.length,native.length)
    assert.equal(pairs.length*2,jobs.length)
    for(const job of jobs){
      const m=native.find(r=>r.id===job.id)
      const pair=pairs.find(r=>r.id===job.id.slice(0,-2))
      assert.equal(job.digest,m.scriptSHA256)
      assert.deepEqual([m.missing,m.wrong,m.changedStates,m.changedChecks],['-','0','0','0'])
      const results=proof.filter(r=>r.id===job.id)
      assert.equal(results.length,job.unit==='uel0303'?4:5)
      for(const r of results){
        assert.deepEqual([r.script,r.native,r.manifest],[job.digest,m.nativeSHA256,job.probe?pair.probeSHA256:pair.ordinarySHA256])
        assert.deepEqual([+r.states,+r.views,+r.checks,+r.reports,+r.missing],[501,501,11,11,0])
        assert.equal(r.arm==='sim-96'?r.layer==='-':pins.has(r.layer),true)
      }
    }
  }
})

test('Carrier timer height follows the previous solved pose under held open and fractional landing',()=>{
  const frames=load('carrier-local'),water=load('land/carrier-265-water')
  assert.equal(frames.length,24)
  for(const [i,side] of ['reference','sim96'].entries()){
    for(const skin of ['current','previous']){
      const records=frames.filter(r=>r.side===side && r.skin===skin)
      const points=new Map()
      for(const row of records){
        assert.equal(row.openPhase,'42700000')
        assert.equal(row.landPhase,skin==='previous'?'4286ffff':'42900000')
        assert.equal(row.afterLand,row.savedLocal)
        const world=join(decode(row.afterLand),+row.parent<0?decode(row.bodyXYZ_WXYZ):points.get(row.parent))
        assert.deepEqual(world,decode(row.world))
        points.set(row.slot,world)
      }
      assert.equal(points.size,6)
      const y=points.get('30')[1]
      if(skin==='current')assert(y>12)
      else{
        assert.equal(y,+water[i].worldY)
        assert.equal(Math.fround(12-y),+water[i].depth)
      }
    }
  }
  assert.deepEqual(water.map(r=>[r.route,r.slot,r.wait,r.cursor]),[
    ['shallow','30','3f220320','35'],['above','30','3f4f4e98','36']])
})

test('UAL and UEL timer coverage distinguishes projected aim from measured XYZ and forward',()=>{
  const rows=load('timer-locals')
  assert.equal(rows.length,69)
  const unresolved=[]
  for(const row of rows){
    const world=decode(row.worldXYZ_WXYZ),obs=decode(row.observedXYZForward)
    assert.deepEqual(world.slice(0,3),obs.slice(0,3))
    const fit=rotate([0,0,1],world.slice(3)).every((x,i)=>Object.is(x,obs[i+3]))
    assert.equal(+fit,+row.exact)
    if(!fit)unresolved.push([row.id,+row.tick,+row.slot])
  }
  assert.deepEqual(unresolved,[['cargo-422-uel0303-0-p',294,18]])
  const extra=load('land/cargo-stages')
  assert.deepEqual([extra.length,extra.filter(r=>r.sameXYZ==='0').length,
    extra.filter(r=>r.sameForward==='0').length],[100,3,8])
})

test('Disabling the rider, carrier or group 408 produces distinguishable failures in the sealed runs',()=>{
  const groups=Map.groupBy(proof,r=>r.arm)
  for(const [arm,expected] of Object.entries({
    'sim-96':[22,2,6,4408,94,10670],
    'rider-root':[8,8,4,0,0,0],
    'rider-paths':[8,8,8,0,0,0],
    'land-only':[14,10,10,890,18,2312],
    'carrier-only':[14,6,6,1694,36,3762],
    'omit-408':[14,14,12,0,0,0],
    complete:[22,22,22,0,0,0]
  })){
    const set=groups.get(arm)
    const sum=k=>set.reduce((total,row)=>total+Number(row[k]),0)
    assert.deepEqual([set.length,...['live','ordered','badStates','badChecks','badEntries'].map(sum)],expected)
    assert.equal(sum('strict'),0)
  }
  const first=groups.get('sim-96').find(r=>r.id==='cargo-422-xsl0101-0-p')
  assert.deepEqual([first.firstEvent,first.stage,first.field,first.firstState],['265','control','forwardX','273'])
  const isolated=groups.get('land-only').find(r=>r.id===first.id)
  assert.deepEqual([isolated.firstEvent,isolated.stage,isolated.field,isolated.firstState],
    ['265','random','helper','273'])
  assert.deepEqual(groups.get('omit-408').filter(r=>+r.badEvents).map(r=>+r.badEvents),[438,382])
})
