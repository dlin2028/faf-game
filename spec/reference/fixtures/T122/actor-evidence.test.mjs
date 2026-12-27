import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

function table(name) {
  const file = new URL(name + '.tsv', import.meta.url)
  const [head, ...rows] = readFileSync(file, 'utf8').trimEnd().split(/\r?\n/).map(s => s.split('\t'))
  assert.equal(new Set(head).size, head.length)
  return rows.map(row => {
    assert.equal(row.length, head.length)
    assert(row.every(cell => cell.trim() && cell === cell.trim()))
    return Object.fromEntries(head.map((field, i) => [field, row[i]]))
  })
}

const read = name => table('actor-' + name)
const runs = read('runs')
const old = table('../T113/runs')
const inputs = table('../T113/inputs')
const earlier = table('../T113/roles')
const reversal = table('../T116/runs')
const reversedRoles = table('../T116/roles')
const [ship] = table('../T116/kits')
const codes = ['B','S','C','H']
const bases = [1,3,33,35,37,39]
const roles = ['server','clean','sampled','observer','focused','dump']
const hash = data => createHash('sha256').update(data).digest('hex')
const stream = (values,step) => hash(values.map((v,i) => i*step+' '+v+'\r\n').join(''))
const hex = s => assert.match(s,/^[0-9a-f]{64}$/)
const sum = (rows,field) => rows.reduce((s,r) => s + Number(r[field]),0)
const overlap = (a,b) => [Math.min(a,b), Math.max(0,a-b), Math.max(0,b-a)]
const warning = '4152832b4709113407d086183c90e812faf63abfbb476d4975c3f82a51f7062f'
const trace = 'e950d1ecd98eb542ed69786734d0e00fd276b20cdc31929bcfec7748e24254b6'
const manifests = {B:ship.restored,S:ship.manifest,
  C:'b9deb34699b65577f36a1491bbab2a8ef9a276c7280a46fc94705f73ff41ddba',
  H:'a083a7e298dafdf2298b113369e8d2d8f79fda7179ce6a1c4ce8d917e2ece615'}
const bytes = {B:3467217834,S:3467217854,C:3467217846,H:3467217842}
const rowsByRun = Object.fromEntries(runs.map(run => [run.trial,{run}]))
const tables = 'roles reports within faults births combat aim directions projectiles layers native hits losses later'.split(' ')
for (const name of tables) {
  for (const group of Object.values(rowsByRun)) group[name] = []
  for (const row of read(name)) rowsByRun[row.trial ?? row.test][name].push(row)
}
const beats = read('states')
const states = run => beats.filter(r => r.base===run.base).map(r => r[run.code])
function expect(row, fields) {
  assert(row)
  for (const [key, value] of Object.entries(fields)) assert.equal(row[key],String(value),(row.trial ?? row.test)+' '+key)
}
const group = (base,code) => rowsByRun[runs.find(r => +r.base===base && r.code===code).trial]
const reportValues = g => g.reports.map(r => r.digest)

function admission(g,index) {
  const {run,reports,roles:records,within} = g
  const code = codes[Math.floor(index/12)*2 + index%2]
  const base = bases[Math.floor(index%12/2)]
  const actor = base>3
  const expected = base + Number(actor && (code==='S' || code==='C' && base===35 || code==='H' && base===39))
  const ref = old[expected-1], source = inputs[base-1]
  const trial = String(index+1).padStart(2,'0')+'-'+code+'-'+source.trial.slice(3,-3)
  const cap = actor ? 220 : 32
  const n = actor ? 5 : 1
  expect(run,{trial,base,code,expected,seed:9821,cap,roles:actor?4:6,manifest:manifests[code],totalBytes:bytes[code],
    match:source.match,clean:source.clean,sampled:source.sampled,reports:n,missing:0,extra:0,wrong:0,invalid:0,flags:base===1?0:2})
  if (code==='B') expect(run,{init:source.sampledInit})
  for (const value of [run.recording,run.init,run.states,run.checks]) hex(value)
  const live = states(run)
  assert.equal(live.length,cap+1)
  for (const s of live) assert.match(s,/^[0-9a-f]{16}$/)
  assert.equal(run.states,stream(live,1))
  assert.equal(reports.length,n)
  assert(+run.advances>cap)
  expect(run,{bytes:(base===1?2019:1887)+7*run.advances+23*n})
  let prior = 0
  for (const [i,r] of reports.entries()) {
    assert.match(r.digest,/^[0-9a-f]{32}$/)
    expect(r,{source:0,beat:i*50,inside:Number(+r.prior>i*50)})
    assert(+r.prior>=prior && +r.prior>=i*50 && +r.prior<=i*50+(i?127:0) && +r.prior<+run.advances)
    prior = +r.prior
  }
  assert.equal(run.checks,stream(reportValues(g),50))
  if (!actor || ['B','S'].includes(code)) expect(run,{states:ref.states,checks:ref.checks})
  assert.deepEqual(records.map(r=>r.name),roles.slice(0,+run.roles))
  const control = group(1,code).roles
  for (const [i,r] of records.entries()) {
    const baseline = earlier.find(o=>o.trial===ref.trial && o.role===r.name)
    const view = i>0 && i<4
    expect(r,{focus:i<4?-1:0,exit:0,verdict:i?'zero':'cap',strict:'rejected',warning,trace,
      control:control[i].log,warnings:7+Number(run.errors),faults:run.errors,checks:n,checksDigest:run.checks,
      states:i?+run.advances+3:cap+1,statesDigest:i===0?run.states:records[i<4?2:4].statesDigest,
      registry:i?5334:'-',readSet:baseline.readSet,shipReads:i&&actor?1:'-',actionDigest:baseline.actionDigest,
      events:i===1?records[1].actions:records[0].events,actions:records[1].events})
    if (!actor || ['B','S'].includes(code)) expect(r,{eventDigest:baseline.eventDigest})
    if (base===3) expect(r,{events:33})
    for (const value of [r.log,r.warningDigest,r.eventDigest,r.statesDigest,r.actionDigest]) hex(value)
    if (i===3) hex(r.query)
    else expect(r,{query:'-'})
    if (view) {
      assert(+r.packets>=+r.states && +r.entries>=+r.packets)
      expect(r,{livePackets:records[2].livePackets,liveEntries:records[2].liveEntries})
      for (const value of [r.viewsDigest,r.entriesDigest,r.livePackets,r.liveEntries]) hex(value)
    } else expect(r,{packets:'-',entries:'-',livePackets:'-',liveEntries:'-'})
  }
  let k=0
  function check(from,to,lane,count) {
    const a=records[from], b=records[to], row=within[k++]
    const [shared,left,right]=overlap(+a[count],+b[count])
    expect(row,{from:a.name,to:b.name,stream:lane,shared,left,right})
    if (lane==='readOrder') assert(+row.count>0 && +row.last<shared && +row.first>=0)
    else expect(row,{first:'-',last:'-',count:0})
  }
  for (const i of [2,1,3]) check(0,i,'states','states')
  for (const [i,j] of [[1,2],[2,3],[4,5]]) {
    if (!records[j]) continue
    if (records[i].packets!==records[j].packets) for (const lane of ['views','entries']) check(i,j,lane,'packets')
    check(i,j,'readOrder','reads')
  }
  assert.equal(k,within.length)
}

test('T122 uses fresh B and S controls, ordered roles and all source-zero reports',()=>{
  assert.equal(runs.length,24)
  assert.equal(Object.keys(rowsByRun).length,24)
  assert.equal(sum(runs,'roles'),112)
  assert.equal(sum(runs,'reports'),88)
  assert.equal(beats.length,950)
  for (const base of bases) {
    const rows=beats.filter(r=>+r.base===base)
    rows.forEach((r,i)=>expect(r,{beat:i}))
  }
  for (const [i,run] of runs.entries()) admission(rowsByRun[run.trial],i)
})
const comparison = read('comparison')
const ordered = read('ordered')
const edges = []
for (const [i,r] of runs.entries()) {
  const g=rowsByRun[r.trial]
  const linked=(label,run,records,code)=>({label,run,roles:records.filter(o=>o.trial===run.trial),code})
  const ref=old[r.expected-1]
  const side=+r.base===+r.expected?'B':'S'
  edges.push([g,linked('T113-'+r.expected,ref,earlier,side)])
  if (r.code==='S' && [35,39].includes(+r.base)) {
    const id=+r.base===35?13:15
    edges.push([g,linked('T116-'+id,reversal[id-1],reversedRoles,'S')])
  }
  for (const earlierRun of runs.slice(0,i).filter(o=>o.base===r.base))
    edges.push([rowsByRun[earlierRun.trial],{...g,label:r.trial,code:r.code}])
}
function range(numbers) {
  return {first:numbers[0]??'-',last:numbers.at(-1)??'-',count:numbers.length}
}
function difference(a,b,width) {
  assert.equal(a.length,b.length)
  const all=a.flatMap((v,i)=>v===b[i]?[]:[width*i])
  const held=all.filter(t=>t>170)
  return {...range(all),prefix:all.length-held.length,held:held.length,heldFirst:held[0]??'-',heldLast:held.at(-1)??'-'}
}
function compareStreams(a,b,records,orders) {
  const live=+a.run.cap+1
  const same=group(+a.run.base,b.code)
  const common=Math.min(+a.run.advances,+b.run.advances)
  const statesDiff=difference(states(a.run),states(same.run),1)
  const checksDiff=difference(reportValues(a),reportValues(same),50)
  const expected={states:statesDiff,checks:checksDiff}
  let pos=0,ordinal=0
  for (const [i,x] of a.roles.entries()) {
    const y=b.roles[i],role=x.name
    assert.equal(role,y.name??y.role)
    const view=role!=='server' && role!=='focused' && role!=='dump'
    for (const lane of view?['states','checks','views','entries']:['states','checks']) {
      const row=records[pos++], field=['views','entries'].includes(lane)?'packets':lane
      const [n,left,right]=overlap(+x[field],+y[field])
      const shared=lane==='checks'?+a.run.reports:live
      expect(row,{common,role,lane,shared,left:0,right:0,tailShared:n-shared,tailLeft:left,tailRight:right})
      if (expected[lane]) expect(row,expected[lane])
      if (view && field==='packets' && b.roles[i].livePackets) {
        const key=lane==='views'?'livePackets':'liveEntries'
        assert.equal(x[key]===y[key],+row.count===0)
      }
      assert.equal(+row.count,+row.prefix + +row.held)
      if (+row.count) assert(+row.first<=+row.last && +row.last<live && +row.last-row.first+1>=+row.count)
      else expect(row,{first:'-',last:'-',heldFirst:'-',heldLast:'-'})
      if (+row.tailDiff) {
        assert(+row.tailFirst>=shared && +row.tailLast<n)
        assert(+row.tailLast-row.tailFirst+1>=+row.tailDiff)
        if (!+row.count && !+statesDiff.count) assert(+row.tailFirst>common)
      } else expect(row,{tailFirst:'-',tailLast:'-'})
    }
    for (const lane of ['events','actions','warnings','damage',...i?['readOrder','readSet']:[]]) {
      const row=orders[ordinal++]
      expect(row,{common,role,lane})
      if (['events','warnings','actions','readSet','readOrder'].includes(lane)) {
        const count=r=>lane.startsWith('read') ? +r.reads || +r.map + +r.open + +r.read || +x.reads
          : lane==='actions'?+x.actions : +r[lane]
        const [shared,left,right]=overlap(count(x),count(y))
        expect(row,{shared,left,right})
      }
      if (lane==='actions' || lane==='readSet') expect(row,{count:0,left:0,right:0})
      if (+row.count) assert(+row.first>0 && +row.last<=+row.shared && +row.last-row.first+1>=+row.count)
      else expect(row,{first:'-',last:'-'})
    }
  }
  expect(orders[ordinal++],{role:'server',lane:'value',shared:a.run.reports,count:checksDiff.count,left:0,right:0})
  const positions=orders[ordinal++]
  expect(positions,{role:'server',lane:'position',shared:a.run.reports,left:0,right:0})
  if (b.reports) {
    const at=a.reports.flatMap((r,i)=>r.prior===b.reports[i].prior?[]:[i+1])
    expect(positions,range(at))
  }
  const q=orders[ordinal++]
  expect(q,{role:'observer',lane:'selectors'})
  if (+b.run.selectors) {
    const [shared,left,right]=overlap(+a.run.selectors,+b.run.selectors)
    expect(q,{shared,left,right})
  }
  assert.equal(pos,records.length)
  assert.equal(ordinal,orders.length)
}
test('all six pairs per case retain their live interval and unilateral reader tails',()=>{
  assert.equal(edges.length,62)
  let n=0,m=0
  for (const [a,b] of edges) {
    const select=r=>r.trial===a.run.trial && r.other===b.label
    const records=comparison.filter(select), orders=ordered.filter(select)
    compareStreams(a,b,records,orders)
    n+=records.length
    m+=orders.length
  }
  assert.equal(n,comparison.length)
  assert.equal(m,ordered.length)
})
const slots={CannonBarrel_R:31,CannonBarrel_L:32,AA_Barrel_R01:36,AA_Barrel_R02:37,AA_Barrel_L01:39,AA_Barrel_L02:38}
const emitter='cfunc_CreateAttachedEmitterL'
const projectile='cfunc_UnitWeaponCreateProjectileL'
const stack='7e857d06ea2ae10f5edd2e2aaf8dd374d26ce92cfc1364fd0478a6839c83ef33'
const priorAim=table('../T113/aim')
const priorDirection=table('../T113/directions')
function combat(g) {
  const {run,births,combat:[c],aim:[aim],directions,projectiles,later,hits,losses,layers,native,faults}=g
  const air=+run.base>=37
  const auto=[35,39].includes(+run.base)
  const cannon=['C','S'].includes(run.code)
  const aa=['H','S'].includes(run.code)
  const target=air?'uea0107':'uel0202'
  const hp=air?500:1500
  expect(births[0],{unit:'urs0201',id:1,army:1,layer:'Water',health:6500,level:0,bones:45,requested:'112,12,160',actual:'112,12,160'})
  expect(births[1],{unit:target,id:1048577,army:2,layer:air?'Air':'Land',health:hp,level:0,requested:air?'120,20,182':'128,16,140'})
  assert.equal(births.length,2)
  const label=air?'AAGun':'ParticleGun'
  const oldTrial=old[+run.base-1].trial
  const {trial,requests,successful,sequence,...aimMatch}=priorAim.find(r=>r.trial===oldTrial)
  expect(aim,aimMatch)
  assert.equal(directions.length,Number(auto))
  if (auto) {
    const {trial,...direction}=priorDirection.find(d=>d.trial===oldTrial)
    expect({...directions[0],label:aim.label},direction)
    assert.notEqual(direction.autoY,direction.holdY)
  }
  const attacks=native.filter(q=>q.api===projectile)
  const errors=native.filter(q=>q.status==='error')
  const hitsByWeapon=attacks.filter(q=>air?+q.index>=36:+q.index<=32)
  expect(aim,{label,requests:hitsByWeapon.length,successful:hitsByWeapon.length,sequence:hitsByWeapon.map(q=>q.index).join(',')||'-'})
  expect(c,{hp,victim:1048577,lastTick:218,errors:errors.length,requests:attacks.length,unassigned:attacks.length-hitsByWeapon.length,
    effects:native.filter(q=>q.t100!=='-').length,postRequests:sum(attacks,'afterDirection'),postBirths:later.filter(r=>r.role==='sampled').length})
  let previous=0
  for (const q of native) {
    assert(+q.ordinal>previous && +q.ordinal<=+run.selectors)
    previous=+q.ordinal
    assert([emitter,projectile].includes(q.api))
    const k=slots[q.selector]
    assert(k || q.selector==='Torpedo_L')
    const available=k && (k!==32 || cannon) && (k!==38 || aa)
    expect(q,{owner:1,arg:2,rule:'extended',kind:'string',status:available?'hit':'error',index:available?k:'-',
      afterDirection:Number(+q.ordinal>+c.lastDirection),t100:q.api===emitter&&k===32?1:q.api===emitter&&k===38?2:'-'})
    if (!available) assert.equal(q.api,emitter)
  }
  const failures=[]
  if (auto && air && !aa) failures.push(['AA_Barrel_L02',11])
  if (auto && !cannon) failures.push(['CannonBarrel_L',air?74:21])
  if (auto && air) failures.push(['Torpedo_L',82])
  assert.deepEqual(errors.map(q=>q.selector),failures.map(f=>f[0]))
  assert.equal(faults.length,4*failures.length)
  for (const name of roles.slice(0,4)) {
    const observed=faults.filter(r=>r.role===name)
    assert.equal(observed.length,failures.length)
    for (const [i,[selector,after]] of failures.entries()) expect(observed[i],{at:i+1,selector,after,signature:stack})
  }
  assert.equal(projectiles.length,+c.extra + +c.shared)
  const extra=projectiles.filter(r=>r.status==='extra')
  expect(c,{shared:2,extra:extra.length,next:extra.length,firstExtra:extra[0]?.t??'-',after:0,noUpdate:0})
  for (const r of projectiles) {
    assert.match(r.id,/^1[a-f0-9]{7}$/)
    assert.match(r.dig,/^[a-f0-9]{16}$/)
    assert(+r.t<=220 && +r.first>=+r.t && +r.updates>0)
    if (r.status==='extra') assert(+r.later>+r.t && +r.later<=220)
    else expect(r,{status:'shared'})
  }
  for (const r of later) assert(+r.tick>220 && +r.first>=+r.tick && +r.last>=+r.first)
  if (!auto) expect(c,{requests:0,extra:0,errors:0,sourceHits:0})
  assert.equal(layers.length,air?2:1)
  expect(layers[0],{layer:air?'Air':'Land',first:8,last:air?70:218,firstHP:hp,lastHP:hp,hits:0})
  if (air) expect(layers[1],{layer:'Water',first:71,last:218,firstHP:hp,lastHP:c.last,hits:hits.length})
  expect(c,{sourceHits:hits.length,hits:hits.length,losses:losses.length,matched:losses.length,last:losses.at(-1)?.to??hp})
  assert.equal(hits.length,air&&auto&&aa?4:0)
  assert.equal(losses.length,Number(hits.length>0))
  for (const [i,r] of hits.entries()) expect(r,{target:1048577,source:1,tick:71,sequence:i+11,preceding:71,layer:'Water'})
  if (losses.length) expect(losses[0],{t:72,from:500,to:480,events:'71@1,71@1,71@1,71@1',matched:true})
}
test('T122 distinguishes native calls, live births, updates, warnings and callbacks',()=>{
  for (const g of Object.values(rowsByRun)) if (+g.run.base>3) combat(g)
})
test('damaged receipts and unsupported attribution fail independently',()=>{
  for (const [index,mutate] of [
    [1,g=>g.roles.pop()],[2,g=>g.roles[3].focus='0'],[3,g=>g.roles[4].events='32'],
    [5,g=>g.run.sampled=g.run.clean],[6,g=>g.roles[1].strict='pass'],[7,g=>g.reports.shift()],
    [8,g=>g.run.manifest=manifests.H],[11,g=>g.faults.reverse()],[12,g=>g.hits[0].source='3'],
    [17,g=>g.within.pop()],[19,g=>g.native[0].arg='1'],[20,g=>g.projectiles.pop()],
    [23,g=>g.reports[4].digest='0'.repeat(32)],[24,g=>g.layers[1].first='72']
  ]) {
    const g=structuredClone(rowsByRun[runs[index-1].trial])
    mutate(g)
    assert.throws(()=>{
      admission(g,index-1)
      if (+g.run.base>3) combat(g)
    },assert.AssertionError)
  }
})
function interval(base,first,second) {
  const a=group(base,first)
  const b=group(base,second)
  return [states(a.run),reportValues(a)].map((values,i)=>{
    const other=i?reportValues(b):states(b.run)
    return values.flatMap((v,j)=>v===other[j]?[]:[j*(i?50:1)])
  })
}
const contiguous=(first,last)=>Array.from({length:last-first+1},(_,i)=>i+first)
test('both hold controls agree and the land split follows the joint at slot 32',()=>{
  for (const base of [1,3,33,37]) for (const code of codes.slice(1)) assert.deepEqual(interval(base,'B',code),[[],[]])
  for (const a of ['B','H']) for (const b of ['C','S'])
    assert.deepEqual(interval(35,a,b),[contiguous(21,220),[50,100,150,200]])
  assert.deepEqual(interval(35,'B','H'),[[],[]])
  assert.deepEqual(interval(35,'S','C'),[[],[]])
})
test('moving a difference across the held boundary or dropping a shutdown row fails',()=>{
  const [a,b]=edges.find(([left,right])=>left.run.trial===runs[6].trial && right.label===runs[7].trial)
  const select=r=>r.trial===a.run.trial && r.other===b.label
  const streams=comparison.filter(select), records=ordered.filter(select)
  for (const [lane,field] of [['states','held'],['checks','heldFirst'],['views','tailLeft'],['entries','tailShared']]) {
    const changed=structuredClone(streams)
    const row=changed.find(r=>r.role==='sampled' && r.lane===lane)
    row[field]=String(+row[field]+1)
    assert.throws(()=>compareStreams(a,b,changed,records),assert.AssertionError)
  }
  assert.throws(()=>compareStreams(a,b,streams,records.slice(0,-1)),assert.AssertionError)
})
test('the two air predictions fail even where state 100 agrees',()=>{
  for (const a of ['B','C']) for (const b of ['S','H'])
    assert.deepEqual(interval(39,a,b),[contiguous(11,220),[50,100,150,200]])
  for (const [a,b] of [['B','C'],['S','H']])
    assert.deepEqual(interval(39,a,b),[[...contiguous(74,80),...contiguous(114,220)],[100,150,200]])
})
