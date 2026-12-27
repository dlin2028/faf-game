import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const table = name => records(read(name+'.tsv'),name)
const digest = rows => hash('sha256',rows.map(row=>row.join('\t')+'\n').join(''))
const requests = table('requests')
const positions = table('positions')
const order = table('error-order')
const earlier = table('earlier')
const checks = table('checks')
const summaries = table('observed')
assert.equal(summaries.length,1)
const [summary] = summaries

test('the observer counts hits, ordinary misses, invalid operations and errors separately',()=>{
  const statuses = table('statuses')
  const counts = Object.fromEntries(statuses.map(r=>[r.status,+r.count]))
  assert.equal(Object.keys(counts).length,statuses.length)
  assert.deepEqual(counts,{hit:8512007,special:281694,count:8522,miss:3051,callback:1141,present:19354,absent:576,error:9})
  assert.equal(summary.rows,'8826354')
  assert.equal(Object.values(counts).reduce((total,n)=>total+n,0),+summary.rows)
  assert.deepEqual([summary.errors,summary.ordinary_misses,summary.invalid,summary.unresolved],
    [String(counts.error),String(counts.miss),String(counts.invalid??0),'0'])
  assert.deepEqual(table('unresolved'),[])
  assert.equal(digest(statuses.map(r=>[r.status,r.count])),summary.statuses_sha256)
  assert.equal(summary.statuses_sha256,'c23f9bbf09ae6b918cf085681aaf795396bc5ca70867c8a771a61e614bce4dfc')
})

function checkErrors(warnings,events) {
  const expanded = []
  for(const w of warnings){
    assert.equal(w.first,String(expanded.length+1),'warning start')
    assert.ok(Number.isInteger(+w.last) && +w.last>=+w.first && +w.last<=+summary.errors,'warning end')
    while(expanded.length<+w.last)expanded.push(w)
  }
  assert.equal(expanded.length,+summary.errors)
  assert.equal(order.length,expanded.length)
  assert.equal(events.length,order.length)
  const counts = new Map()
  const errors = order.map(({ordinal,group},i)=>{
    const q = requests[+group-1]
    const w = expanded[i]
    const e = events[i]
    assert.equal(ordinal,String(i+1),'error ordinal')
    assert.deepEqual([e.ordinal,e.group],[ordinal,group],'query ordinal')
    assert.match(e.query,/^[1-9]\d*$/)
    assert.ok(+e.query>Number(events[i-1]?.query??0) && +e.query<=+summary.rows,'query position '+ordinal)
    assert.equal(q?.group,group,'request group')
    assert.deepEqual([q.selector,q.log_actor,q.api],[w.selector,w.log_actor,'cfunc_'+w.method+'L'],'warning '+ordinal)
    assert.deepEqual([q.reported,q.log_actor,q.arg,q.rule,q.kind,q.status],[q.unit,'-','2','extended','string','error'])
    counts.set(group,(counts.get(group)??0)+1)
    return [q.model.split('/').at(-1),q.reported,q.api,q.arg,q.rule,q.kind,q.selector,'-',q.status]
  })
  assert.equal(requests.length,7)
  assert.deepEqual([...counts],requests.map(q=>[q.group,+q.calls]))
  assert.equal(digest(errors),summary.errors_sha256,'error sequence')
  assert.equal(summary.errors_sha256,'a078af212249d3e7bdb68bc438b834e2eed57909f36042aad0962408719b344a')
  assert.equal(digest(expanded.map(w=>[w.selector,w.log_actor,w.method,w.caller])),
    'a23363b6ff1e46f79b99fcb2a67560e87b66f1ce0aab55e2680870d9c4b8da62','warning sequence')
  assert.deepEqual(events.map(e=>+e.query),[4558744,4558750,5868223,5868239,6959190,7567714,7567715,7569687,7569688])
}

test('all nine query positions join the independent warning sequence through ordinal and group',()=>{
  const warnings = table('warnings')
  checkErrors(warnings,positions)
  const wrongMethod = structuredClone(warnings)
  wrongMethod[2].method = warnings[0].method
  assert.throws(()=>checkErrors(wrongMethod,positions),/warning 5/)
  const wrongGroup = structuredClone(positions)
  wrongGroup[1].group = '2'
  assert.throws(()=>checkErrors(warnings,wrongGroup),/query ordinal/)
})

test('seven error groups identify three unique T06 actors with positive sim-32 reads on every reader',()=>{
  const owners = table('../T06/actors')
  const limits = table('../../model-limits')
  const access = table('../T06/access')
  const runs = table('../T06/runs')
  const actors = table('actors')
  const reads = table('reads')
  assert.deepEqual(actors.map(a=>a.unit),['urs0201','ura0104','xea0306'])
  assert.deepEqual([...new Set(requests.map(r=>r.model))],actors.map(a=>a.model))
  assert.equal(reads.length,3*actors.length)
  for(const {unit,model,test,bound,recording_sha256} of actors){
    assert.equal(model,'/units/'+unit+'/'+unit+'_lod0.scm')
    assert.deepEqual(owners.filter(r=>r.model.endsWith('/'+unit+'_lod0.scm')).map(r=>[r.unit,r.model,r.test]),
      [[unit,model,test]],unit)
    assert.deepEqual(limits.filter(r=>r.vpath===model).map(r=>[r.provider,r.bone_count]),[['units.scd',bound]])
    assert.deepEqual(access.filter(r=>r.vpath===model && r.operations.split(',').includes('read'))
      .map(r=>[r.provider,r.data_on]),[['units.scd',test]])
    assert.deepEqual(runs.filter(r=>r.test===test).map(r=>r.replay_sha256),[recording_sha256])
    const count = unit==='ura0104'?'7':'1'
    assert.deepEqual(reads.filter(r=>r.model===model),['reader','plain','observer'].map(role=>({
      role,model,source:'sim-32',reads:count
    })),unit)
    for(const q of requests.filter(q=>q.model===model)){
      assert.deepEqual([q.unit,q.control,q.measurement],[unit,test,'new'])
    }
  }
})

test('41 earlier tables have two spelling matches on a different model and no matching model and name',()=>{
  const list = path => readdirSync(new URL(path,import.meta.url)).sort()
  const studies = list('../').filter(n=>/^T\d+$/.test(n) && +n.slice(1)<100)
  const files = studies.flatMap(s=>list('../'+s+'/').filter(n=>n.endsWith('model-queries.tsv'))
    .map(n=>'../'+s+'/'+n.slice(0,-4)))
  assert.equal(files.length,41)
  assert.ok(files.includes('../T79/a29-model-queries'))
  const names = new Set(requests.map(q=>q.selector))
  const matches = files.flatMap(file=>table(file).filter(r=>r.kind==='string' && names.has(r.selector))
    .map(r=>[file,r.model,r.selector,r.api,r.index,r.status]))
  assert.deepEqual(matches,['cfunc_CreateEmitterAtBoneL','cfunc_CreateLightParticleL'].map(api=>[
    '../T16/model-queries','/units/ura0107/ura0107_lod0.scm','Front_Right_Leg03_B02',api,'13','hit'
  ]))
  for(const q of requests){
    assert.ok(!matches.some(([,model,name])=>model===q.model && name===q.selector),q.model+' '+q.selector)
  }
  assert.deepEqual(table('prior'),[])
})

function checkEarlier(calls,totals) {
  const prior = table('../T79/requests')
  const controls = table('../T79/a29-model-queries')
  const short = table('../T85/lookup-results')
  const presence = table('../T86/presence')
  const models = read('../../../forms/sim-32/changes.jsonl').trimEnd().split(/\r?\n/).map(line=>JSON.parse(line))
  assert.equal(prior.length,5)
  assert.deepEqual(totals.map(t=>t.group),prior.map(p=>p.group))
  assert.equal(calls.length,5)
  for(const [i,p] of prior.entries()){
    const row = totals[i]
    const same = r=>r.model===p.model && r.selector===p.selector
    const slots = controls.filter(same)
    assert.equal(slots.length,1,p.unit)
    const slot = slots[0].index
    assert.deepEqual([slots[0].status,slots[0].tests],['hit',p.control])
    assert.deepEqual(short.filter(same).map(r=>[r.test,r.status,r.index,r.reference_index]),[[p.control,'hit',slot,slot]])
    assert.equal(models.find(m=>m.path===p.model)?.joints[+slot]?.[0],p.selector,p.unit+' authored slot')
    assert.deepEqual([row.unit,row.model,row.selector,row.expected,row.earlier],[p.unit,p.model,p.selector,slot,p.calls])
    const loads = presence.filter(r=>r.model.toLowerCase()===p.unit && r.level==='0' && r.selector===p.selector)
    assert.deepEqual(loads.map(r=>[r.edition,r.server_errors,r.reader_errors]),[['sim-31',p.calls,p.calls],['sim-32','0','0']])
    assert.deepEqual([row.reader,row.plain,row.observer],Array(3).fill(loads[1].reader_loads),p.unit+' reads')
    assert.ok(+row.reader>0)
    let exactCalls = 0, otherCalls = 0
    for(const q of calls.filter(q=>q.group===p.group)){
      assert.deepEqual([q.reported,q.selector,q.arg,q.rule,q.kind],[p.reported,p.selector,p.arg,p.rule,p.kind])
      const exact = q.api===p.api
      assert.equal(q.exact,String(exact),p.unit+' exact API')
      if(!exact)assert.equal(q.api,'cfunc_UnitWeaponCreateProjectileL')
      assert.deepEqual([q.index,q.status],[slot,'hit'],p.unit+' result')
      assert.match(q.calls,/^[1-9]\d*$/)
      assert.ok(+q.first>0 && +q.last<=+summary.rows && q.last-q.first+1>=+q.calls,p.unit+' query span')
      if(exact)exactCalls+=Number(q.calls)
      else otherCalls+=Number(q.calls)
    }
    assert.deepEqual([row.calls,row.hits,row.errors,row.other],
      [String(exactCalls),String(exactCalls),'0',String(otherCalls)],p.unit+' calls')
  }
  assert.deepEqual(totals.map(r=>[r.unit,+r.calls,+r.hits,+r.errors,+r.other]),[
    ['uaa0203',333,333,0,333],['urs0201',4,4,0,2],['ues0202',0,0,0,0],['ura0104',0,0,0,0],['xsl0303',46,46,0,0]
  ])
  assert.equal(digest(calls.map(r=>Object.values(r))),
    'cdadbd913c92ad0348d7e4e79f05f6e2d5f6028437535dc9433f0d99963e3ee7','earlier request spans')
}

test('three earlier requests recur, two remain unobserved and projectile calls stay separate',()=>{
  checkEarlier(earlier,checks)
  const conflated = structuredClone(earlier)
  conflated[1].exact = 'true'
  assert.throws(()=>checkEarlier(conflated,checks),/uaa0203 exact API/)
  const invented = structuredClone(checks)
  invented[3].calls = invented[3].hits = '7'
  assert.throws(()=>checkEarlier(earlier,invented),/ura0104 calls/)
})
