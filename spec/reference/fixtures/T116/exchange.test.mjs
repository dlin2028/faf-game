import assert from 'node:assert/strict'
import test from 'node:test'
import {byTrial,checkReaders,checkReports,checkTail,digest,fields,read,reads,rows,sum} from '../T113/streams.mjs'

const original = rows('runs'), pairs = rows('pairs')
const earlier = byTrial(original,'','roles startup reports queries writer-faults')
const runs = rows('../T116/runs'), kits = rows('../T116/kits')
const current = byTrial(runs,'../T116/','roles within suffixes reports queries unmatched-queries comparison faults')
const group = id => current[runs[id-1].trial]
const actors = ['urs0201','xea0306','ura0104']
const warnings = [...read('restart.md').matchAll(/\| sim-3[34] \| `([0-9a-f]{64})`/g)].map(m=>m[1])

test('each hybrid replaces one level-zero release row in either direction',()=>{
  const ledger = version => rows('../../../reproduction/sim-'+version)
  const old = new Map([...ledger('24'),...ledger('32-changes')].map(r=>[r.path,r]))
  const next = ledger('34-changes')
  const release = ['paint/d11','forms/sim-34'].map(folder=>JSON.parse(read('../../../'+folder+'/edition.json')))
  assert.deepEqual(next.map(r=>r.path).sort(),actors.map(u=>'content/units/'+u+'/'+u+'_lod0.scm').sort())
  assert.equal(new Set([...kits.map(k=>k.manifest),...release.map(e=>e.manifest_sha256)]).size,8)
  assert.equal(kits.length,6)
  for (const [i,k] of kits.entries()) {
    const unit = actors[Math.floor(i/2)], base = i%2
    const path = 'content/units/'+unit+'/'+unit+'_lod0.scm'
    const files = [old.get(path),next.find(r=>r.path===path)]
    const from = files[base], to = files[1-base]
    digest(k.manifest)
    fields(k,{unit,path,base:33+base,donor:34-base,baseLength:from.bytes,baseFile:from.sha256,
      donorLength:to.bytes,donorFile:to.sha256,files:6500,restored:release[base].manifest_sha256,
      bytes:[3467217834,3467217926][base]-from.bytes+Number(to.bytes)})
  }
})

const selected = pairs.flatMap((r,i)=>+r.stateCount||+r.checkCount?[2*i]:[])
const plan = selected.map(i=>['repeat',i])
for (const unit of actors) {
  plan.push(['control',0,unit],['control',2,unit])
  for (const i of selected) if (original[i].trial.includes(unit==='ura0104'?'death':unit)) plan.push(['exchange',i,unit])
}

function compare({run,comparison,reports,queries,faults,roles,suffixes,within,...tables},index) {
  const [phase,start,unit] = plan[Math.floor(index/2)], side = index%2
  const base = original[start+side], donor = phase==='exchange'?1-side:side
  const expected = original[start+donor], other = original[start+1-donor]
  const kit = unit ? unit+'-'+(33+side)+'from'+(34-side) : '-'
  const trial = String(index+1).padStart(2,'0')+'-'+(unit?kit:phase)+'-'+base.trial
  const previous = earlier[expected.trial], pair = pairs[start/2]
  fields(run,{trial,phase,kit,base:base.trial,expected:expected.trial,earlier:expected.advances,
    flags:base.inspectorFlags,roles:base.roles,cap:base.cap,states:expected.states,checks:expected.checks,faults:expected.errors})
  checkReports(run,reports)
  for (const [i,r] of reports.entries()) {
    const old = previous.reports[i]
    fields(r,{beat:old.t,digest:old.digest,earlierPrior:old.prior,earlierInside:old.inside})
  }
  assert.equal(comparison.length,2)
  for (const [i,key] of ['state','check'].entries()) {
    const live = +(i?expected.reports:expected.statesLive), held = i?1:Math.min(50,live)
    const first = pair[key+'First'], last = pair[key+'Last'], count = pair[key+'Count']
    const heldDifferent = +count && +last>=live-held ? held : 0
    fields(comparison[i],{lane:key+'s',expected:expected.trial,other:other.trial,shared:live,matched:live,
      otherFirst:first,otherLast:last,otherCount:count,otherLeft:0,otherRight:0,held,heldMatch:held,heldDifferent})
    assert.equal(run[key+'s']!==other[key+'s'],+count>0)
  }
  const q = previous.queries[0], extra = index===3?2:0
  assert.equal(queries.length,1)
  fields(queries[0],{earlier:q.total,total:+q.total+extra,shared:q.total,first:'-',last:'-',count:0,left:extra,right:0,
    errors:q.error,t100:q.t100,other:q.otherConsumers})
  assert.equal(tables['unmatched-queries'].length,extra)
  for (const [i,r] of tables['unmatched-queries'].entries())
    fields(r,{side:'current',ordinal:5651+i,model:'-',api:'cfunc_CreateEmitterAtBoneL',arg:2,
      rule:'extended',kind:'number',selector:-2,index:-2,status:'special'})
  assert.equal(faults.length,previous['writer-faults'].length)
  for (const [i,f] of faults.entries()) {
    const old = previous['writer-faults'][i]
    fields(f,{selector:old.selector,line:old.line,after:old.afterSample,
      signature:base.kind==='death'?earlier[base.trial]['writer-faults'][i].trace:old.trace})
  }
  checkReaders(run,roles,within,reads(previous.roles[1]))
  const relay = runs.find(r=>r.kit===kit && r.base===original[side].trial)
  const common = Math.min(+run.advances,+expected.advances)
  let n = 0
  for (const [i,r] of roles.entries()) {
    const old = previous.roles[i]
    const control = unit ? current[relay.trial].roles[i].log : earlier[original[side].trial].startup[i].log
    fields(r,{name:old.role,exit:0,strict:'rejected',exception:warnings[side],control,warnings:7+faults.length,
      events:old.events,actions:previous.roles[1].events,readHash:old.readSet})
    digest(r.log)
    if (extra && r.name==='observer') {
      digest(r.query)
      assert.notEqual(r.query,old.queryDigest)
    } else assert.equal(r.query,old.queryDigest)
    if (run.advances===expected.advances) assert.equal(r.statesDigest,old.statesDigest)
    for (const lane of r.packets==='-'?['states','checks']:['states','checks','views','entries']) {
      const row = suffixes[n++], packets = lane==='views'||lane==='entries'
      const key = packets?'packets':lane, live = +(lane==='checks'?run.reports:expected.statesLive)
      const end = Math.min(+r[key],+old[key])
      const first = run.advances===expected.advances?end:common+(packets?2:1)
      fields(row,{common,role:r.name,lane,tailDiff:Math.max(0,end-first)})
      checkTail(row,+r[key],+old[key],live,first)
    }
  }
  assert.equal(n,suffixes.length)
}

test('all four differences follow the predicted donor through held checks and states',()=>{
  assert.deepEqual(selected,[34,38,42,48])
  assert.equal(runs.length,28)
  assert.equal(sum(runs,'roles'),136)
  assert.equal(sum(runs,'cap')+runs.length,3932)
  assert.equal(sum(runs,'reports'),92)
  assert.equal(rows('../T116/reports').filter(r=>r.prior!==r.earlierPrior).length,56)
  for (const [i,r] of runs.entries()) compare(current[r.trial],i)
})

test('a missing control, split donor, truncated suffix or renamed fault breaks attribution',()=>{
  for (const [id,change] of [
    [11,g=>g.roles.pop()],[13,g=>g.run.expected=g.run.base],[14,g=>g.run.checks=group(13).run.checks],
    [4,g=>g['unmatched-queries'][0].selector='2'],[21,g=>g.faults.reverse()],[22,g=>g.suffixes.pop()],
    [27,g=>g.comparison[1].heldDifferent='0'],[28,g=>g.faults[0].signature=group(27).faults[0].signature]
  ]) {
    const modified = structuredClone(group(id))
    change(modified)
    assert.throws(()=>compare(modified,id-1),assert.AssertionError)
  }
})
