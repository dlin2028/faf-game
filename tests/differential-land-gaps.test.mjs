import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sha256 } from '../tools/files.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { mechanics } from '../tools/differential/coverage.mjs'
import { planInjury } from '../tools/differential/injury-plan.mjs'

const spec=p=>new URL('../spec/'+p,import.meta.url)
const operations=readFileSync(spec('reference/fixtures/T461/operations.tsv'))
const pin='9a5c13e6237548751d56df92e09188e092c8706435ce2405347cb31a71072c18'
const roster=table(spec('reference/fixtures/T306/capabilities.tsv'))
const units=table(spec('v2/attachments/roster.tsv')).map(({id,model,scaleBits},i)=>{
  assert.equal(roster[i].id,id)
  return {id,model,scale:scaleBits,mechanics:mechanics(roster[i]),blocked:model==='-'?['unresolved model']:[]}
})
const plan=(options={},seed=3840)=>planInjury({units,causes:[]},pin,seed,{operations,...options})

test('T469 partitions the complete ledger and regenerates all 23 land pairs from independent windows',()=>{
  const {selection:s,cases}=plan()
  assert.deepEqual([s.scheduled,s.deferred,s.remaining,s.decisions.length,s.groups],[173,502,0,675,23])
  assert.equal(s.operationsSHA256,sha256(operations))
  assert.equal(cases.length,46)
  const hashes=cases.map(c=>generate(c).job.digest)
  assert.equal(sha256(hashes.join('\n')+'\n'),'557edf74297fe3b166c8458b1bdc0b937022e49f93616bebd06250a167d7b3d2')
  const rows=s.decisions.filter(r=>r.state==='scheduled')
  assert.equal(new Set(rows.map(r=>r.id)).size,173)
  for(let i=0;i<23;i++){
    const pair=cases.slice(i*2,i*2+2)
    assert.deepEqual(pair.map(r=>r.probe),[false,true])
    assert.deepEqual(pair[0].actors,pair[1].actors)
    const group=rows.filter(r=>r.group===i)
    assert.equal(new Set(group.map(r=>r.priority)).size,1)
    assert.equal(group.length,pair[0].actors.length)
    for(const r of pair[0].actors)assert.deepEqual(r,group.find(v=>v.id===r.id).actor)
    assert(pair[0].actors.every(v=>v.route.length===1&&v.route[0]===0))
  }
  const joined=[[0,2],[2,8],[10,8],[18,3],[21,2]].flatMap(([offset,batches])=>plan({offset,batches}).cases)
  assert.deepEqual(joined,cases)
  const alternate=plan({},3841)
  assert.deepEqual(alternate.selection.decisions.filter(v=>v.state==='scheduled').map(v=>v.id),rows.map(v=>v.id))
  assert.notDeepEqual(alternate.cases[0].actors,cases[0].actors)
})

test('T469 changes eligibility only for observed mechanics and rejects malformed coverage',()=>{
  const raw=operations.toString('utf8')
  const lines=raw.trimEnd().split(/\r?\n/)
  const i=lines.findIndex(v=>v.startsWith('uec1904\t'))
  const row=lines[i].split('\t')
  assert.equal(row[1],'-')
  assert(row[4].split(',').includes('damage'))
  const change=(n,v)=>Buffer.from(lines.with(i,row.with(n,v).join('\t')).join('\n')+'\n')
  const observed=row.with(1,'damage').with(4,row[4].split(',').filter(k=>k!=='damage').join(','))
  const next=plan({operations:Buffer.from(lines.with(i,observed.join('\t')).join('\n')+'\n')})
  assert.equal(next.selection.scheduled,172)
  assert.equal(next.selection.decisions[i-1].reason,'observed operation')
  for(const data of [change(1,'damage'),change(0,'uec1903'),change(4,'unknown'),Buffer.from(lines.slice(1).join('\n'))])
    assert.throws(()=>plan({operations:data}))
  for(const opts of [{offset:23},{offset:22,batches:2},{batches:0},{offset:-1}])assert.throws(()=>plan(opts))
  for(const seed of [0,-1,0.5,4294967296])assert.throws(()=>plan({},seed))
})

test('T740 reads a full pre-Patrol partition and rejects partial upgrades',()=>{
  const lines=operations.toString('utf8').trimEnd().split(/\r?\n/)
  const eligible=[]
  const upgraded=lines.map((line,i)=>{
    if(!i || !units[i-1].mechanics.includes('patrol'))return line
    eligible.push(i)
    const row=line.split('\t')
    row[4]=row[4]==='-'?'patrol':row[4]+',patrol'
    return row.join('\t')
  })
  assert.equal(eligible.length,294)
  const encode=rows=>Buffer.from(rows.join('\r\n')+'\r\n')
  const full=encode(upgraded)
  const earlier=plan(), current=plan({operations:full})
  assert.deepEqual(current.cases,earlier.cases)
  assert.deepEqual(current.selection.decisions,earlier.selection.decisions)
  assert.equal(current.selection.operationsSHA256,sha256(full))
  assert.notEqual(current.selection.operationsSHA256,earlier.selection.operationsSHA256)
  const i=eligible[0], j=units.findIndex(u=>!u.mechanics.includes('patrol'))+1
  for(const partial of [upgraded.with(i,lines[i]),lines.with(i,upgraded[i]),
    upgraded.with(i,upgraded[i]+',patrol'),upgraded.with(j,upgraded[j]+',patrol')])
    assert.throws(()=>plan({operations:encode(partial)}),/operation partition/)
})

import { checkLayerPaths } from '../tools/differential/candidate.mjs'

const fixture=path=>spec('reference/fixtures/T'+path)
const rows=path=>table(fixture(path+'.tsv'))
const sum=(items,key)=>items.reduce((n,r)=>n+Number(r[key]),0)
const counts=(items,...keys)=>[items.length,...keys.map(k=>sum(items,k))]
const select=(offset,extra)=>plan({offset,batches:1,...extra}).cases

test('T469 preserves actor cells and timing when isolating the first unequal state',()=>{
  const trials=rows('469/trials')
  const reference=[...rows('469/reference/recordings'),...rows('469/reference/reduced-recordings'),
    ...rows('474/passive/records')]
  const recorded=new Map(reference.map(r=>[r.id,r]))
  assert.equal(recorded.size,56)
  const all=plan().cases
  const regenerated=all.flatMap((c,i)=>[36,38].includes(i)?select(i/2,{bounded:true}):[37,39].includes(i)?[]:[c])
  for(const [g,extra] of [[3,{only:'xac1401',bounded:true}],[12,{only:'xrc2201',bounded:true}],[18,{except:'urb3103',bounded:true}],
    [18,{only:'urb3103',bounded:true}]]){
    const before=all[2*g]
    const reduced=select(g,extra)
    for(const c of reduced){
      for(const key of ['start','span','stride','cap'])assert.equal(c[key],before[key])
      for(const {cell,...actor} of c.actors)assert.deepEqual(actor,before.actors[cell])
      if(extra.only)assert.deepEqual(c.actors.map(a=>a.id),[extra.only])
      if(extra.except)assert.equal(c.actors.length,before.actors.length-1)
    }
    regenerated.push(...reduced)
  }
  regenerated.push(...familyCases('passive'))
  const scripts=new Map(regenerated.map(c=>[c.id,generate(c).job.digest]))
  assert.deepEqual([...scripts.keys()].sort(),[...recorded.keys()].sort())
  for(const t of trials){
    const r=recorded.get(t.id)
    assert.equal(t.scriptSHA256,scripts.get(t.id),t.id)
    assert.equal(t.manifestSHA256,r.manifestSHA256)
    assert.equal(t.recordingSHA256,r.replaySHA256)
    assert.equal(t.candidateSHA256,pin)
  }
  const boundary=rows('469/reference/boundary')
  assert.equal(boundary.length,12)
  for(const r of boundary){
    assert.equal(+r.exactStates,241)
    assert.equal(+r.exactChecks,5)
    assert.equal(+r.currentTail,0)
  }
  assert.equal(reference.filter(r=>Number(r.extraFaultLines)>0).length,2)
  assert(!trials.some(t=>t.id.includes('-18-e0bc0b11febe-')||t.id.includes('-18-f457db8741da-')))
  for(const opts of [{only:'xac1401'},{only:'xac1401',except:'xac1401',offset:3,batches:1},
    {only:'xac1401',offset:4,batches:1},{except:'urb3103',offset:18,batches:2}])assert.throws(()=>plan(opts))
})

test('T470 and T474 authorize only observed actors and exact new files in an injury comparison',()=>{
  const files=rows('469/layers').filter(r=>r.version==='T470')
    .concat(rows('474/actions').filter(r=>r.status==='added'))
    .map(r=>[r.path,Number(r.bytes),r.sha256]).sort(([a],[b])=>a<b?-1:1)
  assert.equal(files.length,4)
  const jobs=(...ids)=>[{job:{kind:'injury',actors:ids.map(id=>({id}))}}]
  const job=jobs('uac1902','urb3103','ope2002','xrc1101')
  const check=(list,j=job,have=[])=>checkLayerPaths(list,new Set(have.map(path=>'content'+path)),j)
  check(files)
  check([files[0]],jobs('xsc1902'))
  check([files[2]],jobs('opc5007'))
  for(const [i,[path,bytes,digest]] of files.entries()){
    for(const change of [[path,bytes+1,digest],[path,bytes,'0'.repeat(64)],[path.toUpperCase(),bytes,digest]]){
      assert.throws(()=>check(files.with(i,change)))
    }
    assert.throws(()=>check(files.filter((_,j)=>i!==j)))
    assert.throws(()=>check([files[i]],jobs('uel0001')))
  }
  assert.throws(()=>check([...files,files[0]]))
  assert.throws(()=>check(files,[...job,{job:{kind:'travel'}}]))
  const prop='/env/structures/props/uef_condo01_lod0.scm'
  const layer=[[prop,51664,'0'.repeat(64)]]
  check(layer,jobs('opc2001'),[prop])
  assert.throws(()=>check(layer,jobs('opc2001')))
  assert.throws(()=>check(layer,jobs('xsc1902'),[prop]))
  assert.throws(()=>check(layer,[{job:{kind:'travel'}}],[prop]))
})

test('T469–T476 preserve every published source identity and screened artifact',()=>{
  for(const [dir,count] of [['469/reference',57],['475',5],['476',9]]){
    const index=rows(dir+'/published')
    assert.equal(new Set(index.map(r=>r.file)).size,count)
    assert.equal(index.length,count)
    for(const r of index){
      assert.match(r.sourceSHA256,/^[0-9a-f]{64}$/)
      assert.match(r.file,/^[A-Za-z0-9_-]+\.(tsv|md)$/)
      const bytes=readFileSync(fixture(dir+'/'+r.file))
      assert.equal(sha256(bytes),r.publishedSHA256,r.file)
    }
  }
  const models=rows('473/verification')
  assert.equal(models.length,137)
  assert.equal(new Set(models.map(v=>v.model)).size,137)
  for (const r of models) {
    assert.equal(r.slot,'0')
    assert.equal(r.parent,'-1')
    assert.equal(r.measuredXYZ_WXYZ,r.generatedXYZ_WXYZ)
    assert.notEqual(r.measuredXYZ_WXYZ,r.installedXYZ_WXYZ)
    assert(r.positiveOrdinary.split(',').every(n=>Number(n)>0))
    assert(r.positiveProbe.split(',').every(n=>Number(n)>0))
  }
  const open=rows('473/children')
  assert.deepEqual(counts(open,'children','preservedChildLocals','referenceLocalPoseGaps'),[12,64,64,64])
  assert.equal(open.filter(v=>v.referenceParentGaps!=='-').flatMap(v=>v.referenceParentGaps.split(',')).length,10)
  const adds=rows('474/actions').filter(r=>r.status==='added')
  assert.deepEqual(adds.map(r=>r.path).sort(),rows('474/access').filter(r=>r.loaded==='yes').map(r=>r.vpath).sort())
})

test('T471–T475 separate state recovery from sampled positions and reader tails',()=>{
  const trials=rows('469/trials')
  const byVersion=v=>trials.filter(t=>t.version===v)
  const regular=byVersion('sim-102').filter(t=>!t.cut.startsWith('min'))
  assert.deepEqual(counts(regular,'live','ordered','stateDiff'),[40,36,20,310])
  assert.deepEqual(counts(byVersion('T470'),'live','ordered','stateDiff'),[8,8,4,0])
  const minimal=v=>byVersion(v).filter(t=>t.cut.startsWith('min'))
  assert.deepEqual(counts(minimal('sim-102'),'live','stateDiff'),[4,0,318])
  assert.deepEqual(counts(minimal('T471'),'live','ordered','stateDiff'),[2,2,2,0])
  assert.deepEqual(counts(minimal('T472-rest'),'live','ordered','stateDiff'),[2,0,1,112])
  assert.deepEqual(counts(minimal('T472-action'),'live','ordered','stateDiff'),[2,2,1,0])
  assert.deepEqual(counts(minimal('T472-both'),'live','ordered','stateDiff'),[2,2,2,0])
  const full=byVersion('T474')
  assert.deepEqual(counts(full,'live','ordered','eventDiff'),[48,48,47,19])
  const patch=new Map(rows('475/trials').map(t=>[t.id,t]))
  assert.equal(patch.size,4)
  const combined=full.map(r=>{
    const next=patch.get(r.id)
    if(!next)return r
    for(const k of ['scriptSHA256','recordingSHA256','manifestSHA256','candidateSHA256'])assert.equal(next[k],r[k])
    return next
  })
  assert.deepEqual(counts(combined,'live','ordered','states','checks','entries','events','eventDiff','strict'),
    [48,48,48,11568,240,228656,47445,0,0])
  const probes=rows('469/observations').filter(r=>r.version==='T474'&&!patch.has(r.id))
    .concat(rows('475/observations'))
  assert.deepEqual(counts(probes,'samples','different'),[173,14482,0])
  assert.equal(new Set(probes.map(r=>r.actor)).size,173)
})

test('T476 narrows the remaining deployment discrepancy without crediting the unused control',()=>{
  const trials=rows('476/trials')
  const byVariant=v=>trials.filter(t=>t.variant===v)
  const before=byVariant('baseline')
  assert.deepEqual(counts(before,'ordered','unequal'),[6,3,237])
  assert.deepEqual(counts(byVariant('targets'),'ordered','unequal'),[6,5,42])
  assert.deepEqual(counts(byVariant('drop476'),'ordered','unequal'),[6,6,0])
  for(const v of ['baseline','targets','drop476']){
    const part=byVariant(v)
    assert.deepEqual(part.map(r=>[r.id,r.manifestSHA256,r.replaySHA256]),before.map(r=>[r.id,r.manifestSHA256,r.replaySHA256]))
    assert.deepEqual(counts(part,'live','states','checks','entries','markers','reads308'),[6,6,1406,34,12858,2073,0])
    assert(sum(part,'reads307')>0&&sum(part,'reads309')>0)
  }
})
