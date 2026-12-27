import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const eq = assert.deepEqual
const sha = value => createHash('sha256').update(value).digest('hex')
const sum = (rows, key) => rows.reduce((n,r) => n + Number(r[key]), 0)
const digest = values => sha(values.map((v,i) => i+' '+v+'\r\n').join(''))
const hex = s => assert.match(s,/^[0-9a-f]{64}$/)
const bodies = []
function table(name, archived = false) {
  const path = (archived ? '../T122/' : '') + 'actor-' + name + '.tsv'
  const text = readFileSync(new URL(path, import.meta.url),'utf8').replaceAll('\r\n','\n')
  bodies.push(path+'\t'+sha(text))
  const [head,...rows] = text.trimEnd().split('\n').map(line => line.split('\t'))
  eq(new Set(head).size,head.length)
  return rows.map(row => {
    eq(row.length,head.length,path)
    assert(row.every(cell => /^[A-Za-z0-9@,_.+-]+$/.test(cell)),path)
    return Object.fromEntries(head.map((key,i) => [key,row[i]]))
  })
}
function expect(row, fields) {
  assert(row,JSON.stringify(fields))
  for (const [key,value] of Object.entries(fields)) {
    assert.equal(row[key],String(value),[row.trial,row.base,row.code,row.lane,key].join(' '))
  }
}
const bases = [1,3,33,35,37,39]
const codes = ['PB','NB','BP','BN','PJ','NJ','JP','JN']
const control = {B:'BB',C:'JB',H:'BJ',S:'JJ'}
const donor = code => code.replace('N','J').replace('P','B')
const names = ['server','clean','sampled','observer','focused','dump']
const readers = names.slice(1,4)
const old = table('runs',true)
const fresh = table('runs')
const cases = {}
const get = (base,code) => cases[base+code]
const trialKeys = {}
for (const run of [...old,...fresh]) {
  const base = +run.base, code = control[run.code] ?? run.code
  assert(!get(base,code) && !trialKeys[run.trial])
  cases[base+code] = trialKeys[run.trial] = {run,base,code}
}
const all = Object.values(cases)
const trials = fresh.map(r => trialKeys[r.trial])
const attacks = all.filter(g => g.base > 3)
const common = 'roles reports combat faults hits layers later aim projectiles births directions losses'.split(' ')
for (const name of [...common,'scores','verdicts','lookups']) {
  for (const g of all) g[name] = []
  const previous = common.includes(name) ? table(name,true) : []
  for (const r of [...previous,...table(name)]) {
    trialKeys[r.trial][name].push(r)
  }
}
const priorStates = table('states',true)
for (const r of old) {
  trialKeys[r.trial].states = priorStates.filter(s => s.base===r.base).map((s,i) => {
    expect(s,{beat:i})
    return s[r.code]
  })
}
for (const g of trials) {
  g.baseline = get(g.base,donor(g.code))
  g.states = g.baseline.states.slice()
}
for (const r of table('states')) {
  const g = get(r.base,r.code), i = +r.beat
  assert(g.baseline && i >= 0 && i < g.states.length)
  eq(g.states[i],g.baseline.states[i])
  assert.notEqual(r.state,g.states[i])
  g.states[i] = r.state
}
for (const g of all) g.checks = g.reports.map(r => r.computed ?? r.digest)
const order = table('order')
function recording(g) {
  const {run,base,code,checks,reports,states} = g
  const cap = base > 3 ? 220 : 32
  expect(run,{seed:9821,cap,roles:base>3?4:6,reports:base>3?5:1,flags:base===1?0:2,missing:0,extra:0,wrong:0,invalid:0})
  eq(states.length,cap+1)
  for (const s of states) assert.match(s,/^[a-f0-9]{16}$/)
  eq(run.states,digest(states))
  eq(run.checks,sha(checks.map((c,i) => i*50+' '+c+'\r\n').join('')))
  eq(reports.length,+run.reports)
  assert(+run.advances > cap)
  const start = base===1 ? 2015 : 1883
  const layout = []
  let offset = start, prior = 0
  function frame(size,beat = '-') {
    layout.push([layout.length+1,offset,size,prior,beat].join(' '))
    offset += size
  }
  frame(4)
  for (const [i,r] of reports.entries()) {
    const beat = i*50
    assert.match(r.digest,/^[a-f0-9]{32}$/)
    assert(+r.prior >= prior && +r.prior < +run.advances && +r.prior >= beat && +r.prior-beat <= (i?127:0))
    while (prior < +r.prior) { frame(7); prior++ }
    expect(r,{beat,source:0,digest:checks[i],inside:Number(prior>beat)})
    if (g.baseline) expect(r,{computed:r.digest,ordinal:layout.length+1,offset})
    frame(23,beat)
  }
  while (prior < +run.advances) { frame(7); prior++ }
  eq(offset,+run.bytes)
  expect(order.find(r => +r.base===base && r.code===code),{offset:start,frames:layout.length,layout:sha(layout.join('\n')+'\n')})
}
function roles(g) {
  const {run,base,code,roles} = g
  const source = get(base,'BB')
  const relay = get(1,code)
  eq(roles.map(r=>r.name),names.slice(0,+run.roles))
  for (const [i,r] of roles.entries()) {
    const ref = source.roles[i]
    const allowed = get(1,'BB').roles[i]
    expect(r,{focus:i<4?-1:0,exit:0,verdict:i?'zero':'cap',strict:'rejected',warning:allowed.warning,
      trace:allowed.trace,control:relay.roles[i].log,warnings:7+Number(run.errors),faults:run.errors,
      registry:i?5334:'-',shipReads:i && base>3?1:'-',reads:ref.reads,readSet:ref.readSet,
      actions:ref.actions,actionDigest:ref.actionDigest,events:i===1?r.actions:roles[0].events,
      states:i?+run.advances+3:+run.cap+1,checks:run.reports,checksDigest:run.checks,
      statesDigest:i?roles[i<4?1:4].statesDigest:run.states,warningDigest:roles[0].warningDigest})
    if (i!==1) eq(r.eventDigest,roles[0].eventDigest)
    if (base===3) eq(r.events,'33')
    for (const s of [r.log,r.eventDigest,r.warningDigest,r.statesDigest,r.actionDigest]) hex(s)
    if (i===3) hex(r.query)
    else eq(r.query,'-')
    if (readers.includes(r.name)) {
      assert(+r.packets>=+r.states && +r.entries>=+r.packets)
      for (const s of [r.viewsDigest,r.entriesDigest,r.liveEntries,r.livePackets]) hex(s)
      expect(r,{livePackets:roles[1].livePackets,liveEntries:roles[1].liveEntries})
    } else expect(r,{packets:'-',entries:'-',liveEntries:'-',livePackets:'-'})
  }
}

test('48 new runs and the 24 T122 controls retain their inputs, roles, live histories and deliveries',()=>{
  eq([old.length,fresh.length,priorStates.length,order.length,sum(order,'frames')],[24,48,950,72,12519])
  eq([sum(fresh,'reports'),sum(fresh,'roles'),sum(fresh,'advances')],[176,224,8132])
  const measured = trials.flatMap(g=>g.roles)
  const views = measured.filter(r=>r.packets!=='-')
  eq(measured.filter(r=>r.name!=='server').length,176)
  eq(measured.filter(r=>r.shipReads==='1').length,96)
  eq([views.length,sum(views,'packets'),sum(views,'entries')],[144,25217,220143])
  eq(new Set(all.map(g=>g.run.manifest)).size,12)
  for (const [i,g] of trials.entries()) {
    const {run,base,code,baseline} = g
    const ref = baseline.run
    eq([base,code],[bases[i%6],codes[Math.floor(i/6)]])
    const trial = String(i+1).padStart(2,'0')+'-'+code+'-'+ref.trial.slice(5)
    expect(run,{trial,expected:ref.trial,totalBytes:ref.totalBytes,manifest:get(1,code).run.manifest,
      clean:ref.clean,sampled:ref.sampled,match:ref.match,init:get(base===1?1:3,code).run.init})
    for (const s of [run.manifest,run.recording,run.init]) hex(s)
    eq(g.verdicts.length,1)
    expect(g.verdicts[0],{expected:ref.trial,strict:'rejected',gameplay:+run.errors?'failed':'clean',
      processAndReports:true,errors:run.errors,selectors:0})
  }
  for (const g of all) { recording(g); roles(g) }
})


const pairs = table('pairs')
const edges = [['BB','PB','NB','JB'],['BJ','PJ','NJ','JJ'],['BB','BP','BN','BJ'],['JB','JP','JN','JJ']]
const edgeRows = (rows,p) => rows.filter(r=>r.base===p.base && r.a===p.left && r.b===p.right)
const diff = (x,y) => {
  eq(x.length,y.length)
  return x.flatMap((v,i)=>v===y[i]?[]:[i])
}
function expand(text,lo,hi,step=1) {
  if (text==='-') return []
  const result = []
  for (const part of text.split(',')) {
    const [a,b=a] = part.split('-').map(Number)
    assert(a>=lo && b<=hi && a<=b && a%step===0 && b%step===0)
    if (result.length) assert(a>result.at(-1)+step)
    for (let i=a;i<=b;i+=step) result.push(i)
  }
  return result
}
const stats = points => ({first:points[0]??'-',last:points.at(-1)??'-',count:points.length})
const sizes = (x,y) => ({shared:Math.min(x,y),left:Math.max(0,x-y),right:Math.max(0,y-x)})
const values = g => g.reports.map(r=>r.digest)
const deliveries = g => g.reports.map(r=>r.prior)
const actions = (a,b) => a.roles.filter((r,i)=>r.actionDigest!==b.roles[i].actionDigest || r.actions!==b.roles[i].actions).length

function compare(p,a,b) {
  const cap = +a.run.cap
  const states = diff(a.states,b.states)
  const checks = diff(a.checks,b.checks).map(i=>50*i)
  const packets = expand(p.packetRanges,0,cap)
  const entries = expand(p.entryRanges,0,cap)
  const slot32 = +p.edge<=2
  const changed = donor(a.code)!==donor(b.code)
  const first = !changed ? '-' : a.base===35 && slot32 ? 21 : a.base===39 ? (slot32?74:11) : '-'
  const check = first==='-'?'-':first===74?100:50
  const recovered = states.includes(80) && states.includes(114) && !states.some(i=>i>=81 && i<=113)
  const s = stats(states), c = stats(checks)
  eq(expand(p.states,0,cap),states)
  eq(expand(p.checks,0,cap,50),checks)
  eq(packets,states)
  eq(entries,states)
  for (const i of [1,2,3]) {
    eq(a.roles[i].livePackets===b.roles[i].livePackets,!packets.length)
    eq(a.roles[i].liveEntries===b.roles[i].liveEntries,!entries.length)
  }
  const advances = sizes(+a.run.advances,+b.run.advances)
  expect(p,{...s,checkFirst:c.first,checkLast:c.last,checkCount:c.count,expected:first,firstCheck:check,
    firstStateMatches:s.first===first,firstCheckMatches:c.first===check,
    returned:first===74?recovered:'-',check100:first===74?checks.includes(100):'-',
    packets:packets.length,entries:entries.length,actions:actions(a,b),values:diff(values(a),values(b)).length,
    positions:diff(deliveries(a),deliveries(b)).length,advancesLeft:advances.left,advancesRight:advances.right,
    commands:0,recording:a.run.recording===b.run.recording})
  expect(p,{actions:0,recording:!+p.positions && !+p.values && !advances.left && !advances.right})
}
test('all 144 pairs distinguish the first split, recovery, check 100 and recording differences',()=>{
  let n=0
  for (const base of bases) for (const [k,edge] of edges.entries()) {
    for (const [i,left] of edge.entries()) for (const right of edge.slice(i+1)) {
      const p = pairs[n++]
      expect(p,{base,edge:k+1,left,right})
      compare(p,get(base,left),get(base,right))
    }
  }
  eq(n,pairs.length)
  const changes = field => pairs.filter(p=>p[field]==='false').map(p=>[p.base,p.left,p.right].join(' '))
  const air = ['39 NB JB','39 NJ JJ','39 BN BJ','39 JN JJ']
  eq(changes('firstStateMatches'),['35 NB JB','35 NJ JJ',...air])
  eq(changes('firstCheckMatches'),air)
  eq(changes('returned'),['39 BJ NJ','39 PJ NJ'])
  eq(changes('check100'),[])
  eq(pairs.filter(p=>p.returned==='true').length,6)
  eq(pairs.filter(p=>+p.positions).length,96)
  eq(pairs.filter(p=>+p.advancesLeft || +p.advancesRight).length,119)
  eq(pairs.filter(p=>p.recording==='true').length,11)
  eq(pairs.filter(p=>+p.positions && !+p.values && !+p.advancesLeft && !+p.advancesRight).length,10)
  eq(['count','checkCount','positions'].map(k=>sum(pairs,k)),[5049,100,342])
})
function scores(g) {
  const b = g.baseline
  const p = pairs.find(p=>+p.base===g.base && [p.left,p.right].includes(g.code) && [p.left,p.right].includes(b.code))
  const streams = {
    states:diff(g.states,b.states), checks:diff(g.checks,b.checks).map(i=>50*i),
    views:expand(p.packetRanges,0,+g.run.cap), entries:expand(p.entryRanges,0,+g.run.cap), actions:[]
  }
  eq(actions(g,b),0)
  eq(g.scores.map(r=>r.lane),Object.keys(streams))
  for (const r of g.scores) {
    const {lane} = r
    const points = streams[lane]
    const roles = ['views','entries'].includes(lane)?readers:g.roles.map(r=>r.name)
    const prefix = points.filter(i=>i<=170).length
    expect(r,{expected:b.run.trial,roles:roles.join(','),prefix:lane==='actions'?'-':prefix,
      held:lane==='actions'?'-':points.length-prefix,count:points.length,verdict:points.length?'failed':'matched'})
  }
}
test('the 960 donor scores keep the held interval and the ordered actions separate',()=>{
  const failures = {states:0,checks:0,views:0,entries:0,actions:0}
  let count=0
  for (const g of trials) {
    scores(g)
    for (const r of g.scores) {
      const n = r.roles.split(',').length
      count += n
      if (r.verdict==='failed') failures[r.lane] += n
    }
  }
  eq(count,960)
  eq(failures,{states:24,checks:16,views:18,entries:18,actions:0})
})

const tails = table('tails')
function shutdown(p,rows) {
  const a=get(p.base,p.left), b=get(p.base,p.right)
  const start=+a.run.cap+1
  let j=0
  for (const [i,x] of a.roles.entries()) {
    if (!i) continue
    const y = b.roles[i]
    for (const lane of i<4?['states','views','entries']:['states']) {
      const field = lane==='states'?'states':'packets'
      const r = rows[j++]
      const span = sizes(+x[field]-start,+y[field]-start)
      expect(r,{role:x.name,lane,...span})
      const unequal = expand(r.ranges,start,start+span.shared-1)
      eq(unequal.length,+r.count)
      if (!+p.count && unequal.length) assert(unequal[0]>Math.min(+a.run.advances,+b.run.advances))
      const hash = lane+'Digest'
      eq(x[hash]===y[hash],!+p.count && !unequal.length && !span.left && !span.right)
    }
  }
  eq(j,rows.length)
}
test('reader shutdown comparisons retain shared differences and both unilateral tails',()=>{
  eq(tails.length,1392)
  for (const p of pairs) shutdown(p,edgeRows(tails,p))
  for (const [lane,changed,unpaired] of [['states',443,431],['views',369,380],['entries',369,380]]) {
    const rows=tails.filter(r=>r.lane===lane)
    eq(rows.filter(r=>+r.count).length,changed)
    eq(rows.filter(r=>+r.left || +r.right).length,unpaired)
  }
})

const within = table('within')
const ordered = table('ordered')
function bounds(row,x,y,start) {
  expect(row,sizes(x,y))
  if (+row.count) {
    assert(+row.first>=start && +row.last<+row.shared+start && row.last-row.first+1>=+row.count)
  } else expect(row,{first:'-',last:'-'})
}
test('all equal-focus role pairs retain unequal lengths and read order',()=>{
  let total=0, used=0
  for (const g of trials) {
    const rows=within.filter(r=>get(r.base,r.code)===g)
    for (const [i,x] of g.roles.entries()) for (const y of g.roles.slice(i+1)) {
      if (x.focus!==y.focus) continue
      const streams=['states','checks',i===1 || y.name==='clean'?'actions':'events','warnings']
      if (i>0) streams.push('readOrder','reads')
      if (i>0 && i<4) streams.push('views','entries')
      for (const stream of streams) {
        total++
        const field = ['views','entries'].includes(stream)?'packets':stream==='readOrder'?'reads':stream
        const row = rows.find(r=>r.from===x.name && r.to===y.name && r.stream===stream)
        eq(Boolean(row),x[field]!==y[field] || stream==='readOrder')
        if (!row) continue
        used++
        bounds(row,+x[field],+y[field],0)
        eq(+row.count>0,stream==='readOrder')
      }
    }
  }
  eq([total,used],[1824,within.length])
})
test('ordered event, warning, damage, selector, report and read differences retain their own positions',()=>{
  let total=0, used=0
  for (const p of pairs) {
    const a=get(p.base,p.left), b=get(p.base,p.right), rows=edgeRows(ordered,p)
    function check(role,lane,x,y,different,at) {
      total++
      const row = rows.find(r=>r.role===role && r.lane===lane)
      eq(Boolean(row),different || +x!==+y,[a.base,a.code,b.code,role,lane].join(' '))
      if (!row) return
      used++
      bounds(row,+x,+y,1)
      if (at) expect(row,stats(at))
    }
    for (const [i,x] of a.roles.entries()) {
      const y=b.roles[i], role=x.name
      for (const [lane,digest] of [['actions','actionDigest'],['events','eventDigest'],['warnings','warningDigest']]) {
        check(role,lane,x[lane],y[lane],x[digest]!==y[digest])
      }
      check(role,'damage',i===1?0:a.hits.length,i===1?0:b.hits.length,false,[])
      if (i) {
        check(role,'readSet',x.reads,y.reads,x.readSet!==y.readSet)
        check(role,'readOrder',x.reads,y.reads,true)
      }
    }
    check('observer','selectors',a.run.selectors,b.run.selectors,a.roles[3].query!==b.roles[3].query)
    check('server','commands',+a.run.advances+1,+b.run.advances+1,false,[])
    for (const [lane,read] of [['value',values],['position',deliveries]]) {
      const at=diff(read(a),read(b)).map(i=>i+1)
      check('server',lane,a.reports.length,b.reports.length,at.length>0,at)
    }
  }
  eq([total,used],[4320,ordered.length])
})

const calls = table('native')
const emitter = 'cfunc_CreateAttachedEmitterL'
const projectile = 'cfunc_UnitWeaponCreateProjectileL'
for (const g of attacks) g.native=calls.filter(r=>get(r.base,r.code)===g)
for (const r of table('native',true)) {
  const {ordinal,selector,index,status,t100,afterDirection} = r
  const call = r.api===emitter?'emitter':'projectile'
  trialKeys[r.trial].native.push({ordinal,selector,index,status,t100,afterDirection,call})
}
for (const g of attacks.filter(g=>!g.baseline)) g.native.sort((a,b)=>a.ordinal-b.ordinal)
const slots={URS0201:0,WakeFront_R:26,WakeFront_L:27,WakeBack:28,CannonBarrel_R:31,
  CannonBarrel_L:32,AA_Barrel_R01:36,AA_Barrel_R02:37,AA_Barrel_L02:38,AA_Barrel_L01:39}
const positions=table('positions')
const placements=table('placements')
const requests=table('requests')
function lookups(g) {
  const {base,code,native} = g
  const sampled = base>=37 ? 38 : 32
  const position=positions.find(r=>get(r.base,r.code)===g)
  for (const side of [0,1]) {
    const slot = side ? 38 : 32
    const name = side ? 'AA_Barrel_L02' : 'CannonBarrel_L'
    const present = donor(code)[side]==='J'
    const samples = sampled===slot ? 211 : 0
    if (samples) {
      expect(position,{first:8,last:218,slot,name:present?name:'Lug'+slot})
      hex(position.position)
      hex(position.direction)
    }
    const calls = native.filter(r=>r.selector===name)
    const apiCounts = [
      [emitter,calls.filter(c=>c.call==='emitter').length,0],
      [projectile,calls.filter(c=>c.call==='projectile').length,0],
      ['cfunc_EntityGetPositionL',0,samples],
      ['cfunc_EntityGetPositionXYZL',present?samples:0,0],
      ['cfunc_EntityGetBoneDirectionL',present?samples:0,present?0:samples]
    ].filter(([,s,n])=>s+n)
    apiCounts.push(['all',calls.length+(present?2*samples:0),samples*(present?1:2)])
    const actual=g.lookups.filter(r=>+r.slot===slot)
    eq(actual.length,apiCounts.length)
    for (const [api,strings,numeric] of apiCounts) {
      expect(actual.find(r=>r.api===api),{name,expected:present?'hit':'miss',strings,numeric,numericHits:numeric,
        hits:present?strings:0,misses:present?0:strings,wrong:0,verdict:strings?'matched':'silent'})
    }
  }
}
test('measured selector attempts distinguish silence, misses and numeric access by API',()=>{
  for (const g of attacks) lookups(g)
  const totals=trials.flatMap(g=>g.lookups.filter(r=>r.api==='all'))
  eq(['strings','hits','misses','numeric'].map(k=>sum(totals,k)),[7289,7277,12,10128])
  eq(totals.filter(r=>r.verdict==='silent').length,32)
  eq(positions.length,48)
  let changed=0, compared=0
  for (const p of pairs.filter(p=>+p.base>3)) {
    const a=get(p.base,p.left), b=get(p.base,p.right)
    const rows=edgeRows(requests,p)
    for (const slot of ['32','38']) {
      const apiRows=g=>g.lookups.filter(r=>r.slot===slot)
      const apis=new Set([...apiRows(a),...apiRows(b)].map(r=>r.api))
      for (const api of apis) {
        compared++
        const count=(g,k)=>Number(apiRows(g).find(r=>r.api===api)?.[k]??0)
        const s=count(b,'strings')-count(a,'strings'), n=count(b,'numeric')-count(a,'numeric')
        if (!s && !n) continue
        changed++
        expect(rows.find(r=>r.slot===slot && r.api===api),{added:Math.max(s,0),missing:Math.max(-s,0),
          numericAdded:Math.max(n,0),numericMissing:Math.max(-n,0)})
      }
    }
  }
  eq([compared,changed],[568,requests.length])
})
test('placement comparisons include only the 211 measurements of the sampled slot',()=>{
  eq(placements.length,192)
  for (const p of pairs.filter(p=>+p.base>3)) {
    const rows=edgeRows(placements,p)
    const a=positions.find(r=>r.base===p.base && r.code===p.left)
    const b=positions.find(r=>r.base===p.base && r.code===p.right)
    const sameRecord = (x,y)=>'PJ'.includes(x)==='PJ'.includes(y)
    const air = +p.base>=37
    const index = air ? 1 : 0
    const recordChanged = !sameRecord(p.left[index],p.right[index])
    const late = +p.base===39 && donor(p.left)[0]!==donor(p.right)[0]
    const auto = +p.base===35 || +p.base===39
    const position = late?'115-218':recordChanged?'8-218':'-'
    const direction = late?'115-218':recordChanged && auto?(air?'11-79':'12-218'):'-'
    for (const [label,ranges] of [['position',position],['direction',direction]]) {
      const points=expand(ranges,8,218)
      expect(rows.find(r=>r.label===label),{slot:a.slot,shared:211,left:0,right:0,ranges,...stats(points)})
      eq(a[label]===b[label],!points.length)
    }
  }
})

function combat(g) {
  const {run,base,code,native,births,faults,hits,losses,layers,later,projectiles} = g
  const air = base>=37, auto = base===35 || base===39
  const hold = get(auto?base-2:base,code)
  const ref=get(base,'BB')
  const [c]=g.combat, [aim]=g.aim
  const content = list => list.map(({trial,...row})=>row)
  eq([g.combat.length,g.aim.length,births.length,g.directions.length],[1,1,2,Number(auto)])
  eq(content(births),content(ref.births))
  eq(content(g.directions),content(ref.directions))
  for (const k of ['label','first','last','targetTicks','other','different','firstAngle','h','p']) {
    eq(aim[k],ref.aim[0][k])
  }
  const [ship,victim]=births
  expect(ship,{unit:'urs0201',level:0,bones:45,army:1,layer:'Water',health:6500})
  expect(victim,{unit:air?'uea0107':'uel0202',army:2,health:air?500:1500})
  let previous=0
  for (const row of native) {
    assert(+row.ordinal>previous && +row.ordinal<=+run.selectors)
    previous=+row.ordinal
    const slot=slots[row.selector]
    assert(slot!==undefined || row.selector==='Torpedo_L')
    const hit=slot!==undefined && (slot!==32 || donor(code)[0]==='J') && (slot!==38 || donor(code)[1]==='J')
    if (!hit) eq(row.call,'emitter')
    expect(row,{index:hit?slot:'-',status:hit?'hit':'error',afterDirection:Number(previous>+c.lastDirection),
      t100:row.call==='emitter' && slot===32?1:row.call==='emitter' && slot===38?2:'-'})
  }
  const fired=native.filter(r=>r.call==='projectile')
  const weapon=fired.filter(r=>air?+r.index>=36:+r.index<=32)
  expect(aim,{requests:weapon.length,successful:weapon.length,sequence:weapon.map(r=>r.index).join(',')||'-'})
  const errors=native.filter(r=>r.status==='error')
  const expected=[]
  if (auto && air && donor(code)[1]==='B') expected.push(['AA_Barrel_L02',11])
  if (auto && donor(code)[0]==='B') expected.push(['CannonBarrel_L',air?74:21])
  if (auto && air) expected.push(['Torpedo_L',82])
  eq(errors.map(r=>r.selector),expected.map(([name])=>name))
  eq(+run.errors,expected.length)
  eq(faults.length,4*expected.length)
  for (const role of g.roles) {
    const rows=faults.filter(r=>r.role===role.name)
    eq(rows.length,+role.faults)
    for (const [i,[selector,after]] of expected.entries()) {
      expect(rows[i],{selector,after,at:i+1,signature:'7e857d06ea2ae10f5edd2e2aaf8dd374d26ce92cfc1364fd0478a6839c83ef33'})
      assert(+rows[i].line>+role.profileLine)
    }
  }
  const remaining=hold.projectiles.slice()
  const extra=projectiles.filter(r=>r.status==='extra')
  for (const r of projectiles) {
    assert.match(r.id,/^1[a-f0-9]{7}$/)
    assert.match(r.dig,/^[a-f0-9]{16}$/)
    const i=remaining.findIndex(s=>s.t===r.t && s.id.slice(0,3)===r.id.slice(0,3))
    expect(r,{status:i<0?'extra':'shared',sameId:hold.projectiles.some(s=>s.t===r.t && s.id===r.id)})
    if (i>=0) remaining.splice(i,1)
    assert(+r.t<=220 && +r.updates>0 && +r.first>=+r.t && +r.later>+r.t && +r.later<=220)
  }
  eq(remaining.length,0)
  for (const r of later) {
    assert(readers.includes(r.role))
    assert(+r.tick>220 && +r.first>=+r.tick && +r.last>=+r.first && +r.updates>0)
  }
  expect(c,{requests:fired.length,unassigned:fired.length-weapon.length,errors:errors.length,
    effects:native.filter(r=>r.t100!=='-').length,postRequests:sum(fired,'afterDirection'),
    postBirths:later.filter(r=>r.role==='sampled').length,shared:hold.projectiles.length,
    extra:extra.length,firstExtra:extra[0]?.t??'-',next:extra.length,after:0,noUpdate:0})
  if (!auto) expect(c,{requests:0,extra:0,errors:0})
  eq(layers.length,air?2:1)
  const hp=victim.health
  expect(layers[0],{layer:air?'Air':'Land',first:8,last:air?70:218,firstHP:hp,lastHP:hp,hits:0})
  if (air) expect(layers[1],{layer:'Water',first:71,last:218,firstHP:hp,lastHP:c.last,hits:hits.length})
  const n=auto && air ? ({N:3,J:4})[code[1]]??0 : 0
  eq([hits.length,losses.length],[n,Number(n>0)])
  for (const [i,r] of hits.entries()) expect(r,{target:victim.id,source:ship.id,tick:71,sequence:i+11,preceding:71,layer:'Water'})
  if (n) expect(losses[0],{t:72,from:500,to:n===3?485:480,events:hits.map(r=>r.tick+'@'+r.source).join(','),matched:true})
  expect(c,{victim:victim.id,hp,last:losses[0]?.to??hp,lastTick:218,firstLoss:n?72:'-',hits:n,sourceHits:n,
    firstHit:n?71:'-',lastHit:n?71:'-',losses:losses.length,matched:losses.length,killed:'-',zero:'-',gone:'-'})
}
test('native requests, births, later updates, damage and gameplay failures remain distinct',()=>{
  for (const g of attacks) combat(g)
  eq([sum(fresh,'errors'),fresh.filter(r=>+r.errors).length,trials.flatMap(g=>g.faults).length],[20,12,80])
  eq(trials.flatMap(g=>g.projectiles).filter(r=>r.status==='extra').length,420)
  eq(trials.flatMap(g=>g.later).length,66)
  eq(trials.flatMap(g=>g.hits).length,14)
})
test('altered observations, missing failures and incorrect recoveries are rejected',()=>{
  for (const [base,code,check,mutate] of [
    [35,'NB',recording,g=>g.states[21]=g.baseline.states[21]],
    [35,'NB',recording,g=>g.reports[1].prior='54'],
    [39,'NJ',recording,g=>g.reports[4].digest=g.reports[0].digest],
    [39,'BN',recording,g=>g.reports.pop()],
    [1,'JP',roles,g=>g.roles[4].focus='-1'],
    [3,'NB',roles,g=>g.roles[2].strict='accepted'],
    [39,'NJ',roles,g=>g.roles[3].actionDigest=g.roles[3].eventDigest],
    [35,'NB',scores,g=>g.scores[0].held='34'],
    [39,'BN',scores,g=>g.scores[3].verdict='matched'],
    [39,'PJ',lookups,g=>g.lookups[0].strings='0'],
    [33,'PB',lookups,g=>g.lookups[0].verdict='matched'],
    [35,'NJ',lookups,g=>g.lookups[0].numeric='422'],
    [39,'JN',combat,g=>g.faults.pop()],
    [39,'BN',combat,g=>g.hits[0].source=g.hits[0].target],
    [35,'NJ',combat,g=>g.projectiles.pop()],
    [39,'NJ',combat,g=>g.layers[1].first='72']
  ]) {
    const g=structuredClone(get(base,code))
    mutate(g)
    assert.throws(()=>check(g),assert.AssertionError)
  }
  const p=pairs.find(r=>r.base==='39' && r.left==='BJ' && r.right==='NJ')
  for (const field of ['returned','entryRanges','packetRanges','check100']) {
    const altered={...p,[field]:field.endsWith('Ranges')?'-':String(p[field]!=='true')}
    assert.throws(()=>compare(altered,get(39,'BJ'),get(39,'NJ')),assert.AssertionError)
  }
  const rows=edgeRows(tails,p)
  assert.throws(()=>shutdown(p,rows.slice(0,-1)),assert.AssertionError)
})
test('the screened receipts and the T122 controls match the reviewed tables',()=>{
  eq(sha(bodies.sort().join('\n')+'\n'),'95ad709496451036c32e28cf20b3fe25ef16721394e69848e2c52bc6dc856545')
})
