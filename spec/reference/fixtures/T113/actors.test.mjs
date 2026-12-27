import assert from 'node:assert/strict'
import test from 'node:test'
import {byTrial,checkReaders,checkReports,checkTail,digest,fields,read,reads,rows,sha,sum} from './streams.mjs'

const runs = rows('runs'), pairs = rows('pairs'), inputs = rows('inputs')
const measurements = {
  creation:'probes ordinary-misses',cargo:'transport reservations carriage cargo',
  motion:'motion motion-steps effects',death:'death',
  combat:'aim directions combat target-layers pools native-projectiles projectile-births after-cap'
}
const trials = byTrial(runs,'','roles startup tails reports queries protected writer-faults selector-errors '+
  'consumers births model-reads induced hits losses '+Object.values(measurements).join(' '))
const between = byTrial(pairs,'','between')
const all = Object.values(trials)
const study = kind => all.filter(g=>g.run.kind===kind)
const pad = n => String(n).padStart(2,'0')
const slot = (unit,index) => models[unit][index]
const models = Object.fromEntries(read('../../../forms/sim-34/changes.jsonl').trim().split(/\r?\n/)
  .map(line=>JSON.parse(line)).filter(r=>r.path.endsWith('_lod0.scm')).map(r=>[r.path.split('/')[2],r.joints]))
const racks = ['MissleRackFrontLeft','MissleRackBackLeft','MissleRackBackRight','MissleRackFrontRight']
const tips = [104,94,111,112]
const attacks = {
  'ura0104-air':['120,24,94',['AAAutocannon'],[12,12,12,356]],
  'ura0104-land':['120,16,92',['EMPCannon'],[3,3,2,1492]],
  'urs0201-land':['128,16,140',['ParticleGun'],[1,1,0,1500],[44,40,0,1500]],
  'urs0201-air':['120,20,182',['AAGun'],[4,4,0,500],[62,60,4,480]],
  'xea0306-air':['120,24,104',racks,[0,0,0,500],[4,4,4,420]],
  'xea0306-land':['120,16,94',['PlasmaLeft','PlasmaRight'],[14,14,14,1290]]
}
const plan = {
  relay:['relay'],clock:['clock'],creation:['birth'],
  cargo:['ura0104-SFN','ura0104-NFS','xea0306-SFN','xea0306-NFS'],
  motion:[0,1,2,3,4].map(k=>'slide'+pad(k)),
  combat:Object.keys(attacks).flatMap(k=>[k+'-hold',k+'-auto']),
  death:[9821,9822,9823,9824].map(k=>'death'+k),weapon:['cannon','aa'],light:['light']
}
const cases = Object.entries(plan).flatMap(([kind,labels])=>labels.map(label=>[kind,label]))
const name = run => run.trial.slice(3,-3)
const candidate = run => run.trial.endsWith('-34')
const one = list => { assert.equal(list.length,1); return list[0] }
const vector = s => s.split(',').map(Number)
const f = Math.fround

function admission({run,roles,startup,tails,reports,...tables},i) {
  const [kind,label] = cases[Math.floor(i/2)], side = i%2
  for (const [owner,files] of Object.entries(measurements)) {
    if (kind!==owner) for (const file of files.split(' ')) assert.equal(tables[file].length,0,file+' '+run.trial)
  }
  if (kind!=='combat' && kind!=='death') assert.equal(tables.hits.length+tables.losses.length,0)
  const cap = {cargo:420,motion:80,combat:220,death:220}[kind]??32
  const seed = kind==='death'?+label.slice(-4):9821
  const input = inputs[i], control = inputs[(kind==='relay'?0:2)+side]
  const relay = all[side].startup, init = control.cleanInit
  fields(run,{trial:pad(i+1)+'-'+label+'-'+(33+side),kind,cap,seed,roles:i<4||kind==='motion'?6:4,
    statesLive:cap+1,inspectorFlags:kind==='relay'?0:2,match:input.match,clean:init,sampled:init})
  fields(input,{trial:run.trial,cleanInit:init,sampledInit:init,
    field:control.field,save:control.save,scenario:control.scenario,
    clean:inputs[i-side].clean,sampled:inputs[i-side].sampled})
  if (kind==='relay') fields(input,{field:'-',save:'-',scenario:'-',clean:'-',sampled:'-'})
  else {
    for (const key of ['field','scenario','save','clean','sampled']) digest(input[key])
    if (kind==='clock') fields(input,{clean:sha(read('../T90/clock/clock.lua').replaceAll('\r','')),sampled:input.clean})
    else assert.notEqual(input.clean,input.sampled)
  }
  digest(input.match)
  digest(init)
  if (seed===9821) fields(input,{match:inputs[kind==='relay'?0:2].match})
  else fields(input,{match:inputs[i-side].match})
  checkReports(run,reports)
  checkReaders(run,roles,tails,reads(roles[1]))
  const errors = tables['selector-errors'], faults = tables['writer-faults']
  const category = faults.length?'autonomous':errors.length?'induced':'none'
  fields(run,{category,errors:errors.length})
  assert.equal(startup.length,roles.length)
  assert.equal(tables.protected.length,category==='induced'?roles.length:0)
  for (const [j,r] of roles.entries()) {
    const s = startup[j], line = j?43:47
    fields(r,{verdict:j?'zero':'cap',status:0,signal:'-',stderr:0,warnings:7+faults.length,actionDigest:roles[0].actionDigest})
    fields(s,{role:r.role,strict:'reject',category,profileLine:line+Number(kind!=='relay'),controlLine:line,
      control:relay[j].log,warningDigest:faults.length?startup[0].warningDigest:relay[j].warningDigest})
    for (const d of [s.log,s.warningDigest,r.eventDigest,r.actionDigest]) digest(d)
    if (j!==1 || i<4) fields(r,{eventDigest:roles[0].eventDigest,events:roles[0].events})
    else assert(+r.events>0 && +r.events<+roles[0].events)
    if (i<4) fields(r,{events:i<2?0:33,actionDigest:r.eventDigest})
    if (j) {
      fields(r,{orderDigest:'bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0',readSet:roles[1].readSet})
      assert.equal(reads(r),reads(roles[1]))
      digest(r.readSet)
      digest(r.diskDigest)
    }
    if (j===3) digest(r.queryDigest)
    else assert.equal(r.queryDigest,'-')
    if (category==='induced') {
      const p = tables.protected[j]
      const lines = {motion:[230,84,223,223,223,224],weapon:[84,72,77,77],light:[82,72,75,75]}
      fields(p,{role:r.role,expected:errors.length,strictLine:lines[kind][j]})
      fields(s,{secondFault:p.strictLine})
      digest(p.signature)
      fields(p,{signature:study(kind)[0].protected[j].signature})
      if (j===1) assert.notEqual(p.signature,tables.protected[0].signature)
      else assert.equal(p.signature,tables.protected[0].signature)
    } else if (faults.length) {
      if (j===1) assert(+s.secondFault>+s.profileLine)
      else assert.equal(+s.secondFault,+faults[0].line-(j?7:0))
    } else assert.equal(s.secondFault,'-')
  }
  for (const [a,b] of [[1,2],[2,3]]) for (const k of ['viewsDigest','entriesDigest']) {
    digest(roles[a][k])
    digest(roles[b][k])
    assert.equal(roles[a][k]===roles[b][k],roles[a].packets===roles[b].packets)
  }
}

test('the fixed launches preserve the matched Relay exception, clock, roles, inputs and delivery window',()=>{
  const readers = rows('roles').filter(r=>r.role!=='server')
  assert.equal(runs.length,62)
  assert.equal(inputs.length,62)
  for (const [i,t] of all.entries()) admission(t,i)
  for (const [key,count] of Object.entries({match:5,cleanInit:4,clean:31,sampled:31}))
    assert.equal(new Set(inputs.map(r=>r[key])).size,count)
  assert.equal(new Set(readers.map(r=>r.diskDigest)).size,214)
  assert.deepEqual([sum(runs,'statesLive'),sum(runs,'advances'),sum(runs,'reports'),sum(rows('reports'),'inside')],
    [11646,12290,264,167])
  assert.deepEqual(['states','packets','entries'].map(k=>sum(readers.filter(r=>r[k]!=='-'),k)),[39684,37904,380469])
  assert.equal(readers.reduce((n,r)=>n+reads(r),0),2039429)
  assert.equal(rows('tails').filter(r=>r.stream==='views').length,87)
})

const differences = {'urs0201-land-auto':[21,220,50],'urs0201-air-auto':[11,220,50],
  'xea0306-air-auto':[13,220,50],death9821:[54,97,100]}
const eventDifferences = {
  creation:[5,7],motion:[9,300],weapon:[10,1],light:[8,1],
  'urs0201-land-hold':[15,211],'urs0201-land-auto':[15,370],
  'urs0201-air-hold':[17,211],'urs0201-air-auto':[17,1535],
  'xea0306-air-hold':[17,844],'xea0306-air-auto':[17,3800]
}

test('four live differences survive the same-focus comparison, separately from unilateral tails and script events',()=>{
  assert.deepEqual(pairs.map(r=>r.trial),cases.map(([,label])=>label))
  for (const [i,p] of pairs.entries()) {
    const [a,b] = all.slice(2*i,2*i+2), [first,last,check] = differences[p.trial]??['-','-','-']
    const count = first==='-'?0:last-first+1
    const changed = a.reports.filter((r,j)=>r.digest!==b.reports[j].digest).map(r=>+r.t)
    assert.deepEqual(changed,count?[50,100,150,200].filter(t=>t>=check):[])
    fields(p,{cap:a.run.cap,checkFirst:check,checkLast:changed.at(-1)??'-',checkCount:changed.length})
    for (const key of ['state','packet','entry']) fields(p,{[key+'First']:first,[key+'Last']:last,[key+'Count']:count})
    assert.equal(a.run.states===b.run.states,!count)
    const left = a.roles[0], right = b.roles[0]
    const [eventFirst,eventRows] = eventDifferences[a.run.kind]??eventDifferences[p.trial]??['-',0]
    fields(p,{eventFirst,eventRows,eventLeft:0,eventRight:Math.max(0,right.events-left.events)})
    assert.equal(+right.events- +left.events,b.hits.length-a.hits.length)
    assert.equal(left.eventDigest===right.eventDigest,!eventRows)
    const lanes = between[p.trial].between
    let n = 0
    for (const [j,l] of a.roles.entries()) for (const stream of l.packets==='-'?['states','checks']:['states','checks','views']) {
      const r = b.roles[j], row = lanes[n++], checks = stream==='checks', key = stream==='views'?'packets':stream
      fields(row,{role:l.role,stream,first:checks?check:first,last:checks?p.checkLast:last,count:checks?changed.length:count})
      const end = Math.min(l[key],r[key]), live = checks?+a.run.reports:+a.run.statesLive
      const common = Math.min(a.run.advances,b.run.advances)
      const tailStart = a.run.advances===b.run.advances?end:common+(key==='packets'?2:1)
      checkTail(row,+l[key],+r[key],live,last===220?live:tailStart)
      assert.equal(l[stream+'Digest']===r[stream+'Digest'],!+row.count&&!+row.tailDiff&&l[key]===r[key])
    }
    assert.equal(n,lanes.length)
  }
})

const units = {
  ura0104:['Air',1525,59,.06,'112,25,80'],urs0201:['Water',6500,45,.485,'112,12,160'],
  xea0306:['Air',4500,120,.05,'112,26,80'],urb0101:['Land',2750,71,.05,'64,16,48'],
  ueb0101:['Land',4000,35,.1,'176,16,48'],uel0105:['Land',150,13,.075,'112,16,84'],
  uel0202:['Land',1500,8,.09],uea0107:['Air',500,32,.059],ueb2304:['Land',5000,10,.13]
}

test('every requested birth has a unique live actor and the declared model on every reader',()=>{
  for (const {run,births,'model-reads':files} of all) {
    const [owner,target] = name(run).split('-')
    const wanted = {
      creation:['ura0104','urs0201','xea0306','urb0101','ueb0101'],
      cargo:[owner,'uel0105','uel0202','uel0202'],motion:['xea0306'],
      combat:[owner,target==='air'?'uea0107':'uel0202'],death:['ura0104','ueb2304','ueb2304'],
      weapon:['urs0201'],light:['ura0104']
    }[run.kind]??[]
    assert.deepEqual(births.map(b=>b.unit),wanted)
    assert.deepEqual(files.map(r=>r.unit),[...new Set(wanted)])
    for (const [i,b] of births.entries()) {
      const unit = b.unit, [layer,hp,bones,scale,site] = units[unit]
      const army = i && ['death','combat'].includes(run.kind)?2:1
      let point = site
      if (run.kind==='creation' && i===2) point = '144,26,80'
      if (run.kind==='cargo' && i>=2) point = i===2?'124,16,80':'104,16,80'
      if (run.kind==='combat' && i) point = attacks[owner+'-'+target][0]
      if (unit==='ueb2304') point = i===1?'104,16,104':'120,16,104'
      const model = '/units/'+unit+'/'+unit+'_lod0.scm'
      fields(b,{n:i+1,army,id:army===1?i+1:1048576+i,model,layer,hp,bones,scale:f(scale),fraction:1,requested:point,actual:point})
      if (unit!=='ueb2304') assert.equal(b.orientation,'1,0,0,0')
      const focused = run.kind==='motion'?1:'-'
      fields(files.find(r=>r.unit===unit),{model,instances:wanted.filter(u=>u===unit).length,
        origin:['ueb0101','urb0101'].includes(unit)?'units.nx2':'sim-'+run.trial.slice(-2),
        clean:1,sampled:1,observer:1,focused,dump:focused})
    }
  }
})

const keys = rows('../T100/requests'), results = rows('../T104/results')
const controls = rows('../T104/controls')
const ordinals = list => list.map(r=>+r.ordinal)

test('seven name probes change slot visibility while control hits and Floatation misses persist',()=>{
  for (const {run,probes,'ordinary-misses':misses} of study('creation')) {
    const live = candidate(run)
    assert.deepEqual(ordinals(probes),[86,99,103,115,117,127,166,168,170,172,174,179,186])
    const tests = probes.filter(r=>r.kind==='test')
    assert.equal(tests.length,results.length)
    for (const [i,{unit,selector,reference_index:index}] of results.entries()) {
      assert.equal(slot(unit,index)[0],selector)
      fields(tests[i],{unit,name:selector,liveValid:live,slot:index,reverse:live?selector:'Lug'+index,
        query:live?'hit':'miss',index:live?index:'-'})
    }
    for (const c of controls) {
      const found = probes.filter(r=>r.kind==='control'&&r.unit===c.unit)
      assert.equal(found.length,c.unit==='ueb0101'?2:1)
      for (const r of found) fields(r,{name:c.selector,query:c.status,index:c.index,liveValid:'-',slot:'-',reverse:'-'})
    }
    const missing = Object.groupBy(probes.filter(r=>r.query==='miss'),r=>r.unit+' '+r.name)
    assert.equal(misses.length,Object.keys(missing).length)
    for (const [i,group] of Object.values(missing).entries()) {
      const {unit,name} = group[0]
      fields(misses[i],{unit,model:unit+'_lod0.scm',selector:name,api:'cfunc_EntityIsValidBoneL',
        arg:2,rule:'test',type:'string',count:group.length})
    }
  }
})

const distance = (a,b) => a.reduce((sum,v,i)=>f(sum+f(f(v-b[i])**2)),0)

function transport({run,births,cargo,transport,carriage,reservations}) {
  const [owner,list] = name(run).split('-'), first = owner==='ura0104'
  const control = all[first?6:10], last = first?251:243
  if (run.trial!==control.run.trial) assert.equal(reservations.length,0)
  fields(run,{states:control.run.states,checks:control.run.checks})
  const hooks = models[owner], indices = hooks.map((_,i)=>i)
  const small = indices.filter(i=>hooks[i][0].startsWith('Attachpoint_Clamp'))
  const medium = indices.filter(i=>hooks[i][0].startsWith('Attachpoint_Med_'))
  const origin = vector(births[0].actual)
  const local = i => hooks[i][2].map((v,k)=>f(f(f(v*births[0].scale)+origin[k])-origin[k]))
  const used = new Set(), slots = {}
  assert.equal(small.length,12)
  assert.deepEqual(control.reservations.map(r=>+r.medium),medium)
  for (const [i,m] of medium.entries()) {
    const near = small.map(k=>[k,distance(local(k),local(m))]).sort((a,b)=>a[1]-b[1])
    const ties = near.filter(([,d])=>d===near[0][1]).map(([k])=>k)
    assert.equal(ties.length,4)
    const reserve = ties.slice(0,2), actor = reserve.some(k=>used.has(k))?'conflict':slots.N?'F':'N'
    fields(control.reservations[i],{near:near.map(p=>p.join('=')),ties,reserve,actor})
    if (actor==='conflict') continue
    slots[actor] = m
    for (const k of reserve) used.add(k)
  }
  slots.S = small.find(k=>!used.has(k))
  assert.deepEqual(slots,{N:3,F:first?22:5,S:9})
  assert(distance(origin,vector(births[3].actual))<distance(origin,vector(births[2].actual)))
  fields(one(transport),{list,attach:first?'SNF':'NSF',detach:'SFN',fullFirst:60,fullLast:last})
  assert.deepEqual(cargo.map(r=>r.passenger),['S','F','N'])
  for (const [i,r] of cargo.entries()) {
    const b = births[i+1], k = slots[r.passenger], end = vector(r.end), goal = [160,16,96]
    fields(r,{unit:b.unit,id:b.id,slot:k,hook:hooks[k][0],attach:[first?52:57,60,53][i],detach:last+1,
      first:r.attach,last,before:distance(vector(b.actual),goal),after:distance(end,goal)})
    assert(+r.travel>0 && +r.after<+r.before && end[1]===16)
  }
  for (const [i,r] of carriage.entries()) {
    assert.equal(+r.first,i?+carriage[i-1].last+1:8)
    assert(+r.first<=+r.last)
    const onboard = t => cargo.filter(c=>+t>=+c.first && +t<=+c.last).map(c=>c.passenger).join('')
    const [order,parents,layers] = r.status.split('|')
    assert.equal(order,onboard(r.first))
    assert.equal(order,onboard(r.last))
    assert.equal(parents,'O'+'SFN'.replace(/[SFN]/g,k=>order.includes(k)?'O':k))
    if (order==='SFN') assert.equal(layers,+r.first<202?'Land,Land,Land,Land':'Air,Air,Air,Air')
  }
  fields(carriage.at(-1),{last:418,status:'|OSFN|Land,Land,Land,Land'})
  const strip = rows => rows.map(({trial,...rest})=>rest)
  assert.deepEqual(strip(cargo),strip(control.cargo))
  assert.deepEqual(strip(carriage),strip(control.carriage))
}

test('physical hook order resolves ties, carriage and release independently of the submitted list',()=>{
  for (const group of study('cargo')) transport(group)
})

const sampleTicks = [8,16,24,25,32,40,41,48,56,57,64,78]
const flashes = [16,32,48,64]
const goal = (t,k,selected) => k!==selected||t<25||t>=57?0:t<41?1:-1
const delta = (a,b) => vector(a).map((x,i)=>x-vector(b)[i])

function motion({run,motion,'motion-steps':steps,effects}) {
  const live = candidate(run), selected = +name(run).slice(-2), control = all[live?15:14]
  const m = one(motion), creates = live?32:0
  fields(run,{states:control.run.states,checks:control.run.checks})
  fields(m,{selected,ticks:71,bodies:71,points:71*14,barrelMoved:selected?32:0,markerMoved:selected?creates:0,
    worldShortcutMiss:selected?16:0,positions:creates,client:creates,allLock:89+creates,allClient:44+creates})
  for (const hash of [m.lockHash,m.clientHash,m.joinHash]) digest(hash)
  assert.equal(steps.length,sampleTicks.length*4)
  for (const [i,r] of steps.entries()) {
    const t = sampleTicks[i>>2], k = i%4, d = goal(t,k+1,selected)
    const baseline = control['motion-steps'][i], [label,parent] = slot('xea0306',tips[k])
    assert.equal(parent,[21,20,22,23][k])
    const joint = slot('xea0306',parent)
    assert.equal(joint[1],[13,12,17,18][k])
    const [,s,c] = vector(r.direction), [x,y,z] = vector(r.turret)
    const dy = f(f(.05)*joint[4][1]), dz = f(f(f(.05)*joint[4][2])+d)
    const barrel = [x,f(y+f(f(dy*c)+f(dz*s))),f(z+f(f(dz*c)-f(dy*s)))]
    const marker = vector(r.direction).map((v,j)=>f(barrel[j]+f(v*f(18.360000610351562*f(.05)))))
    fields(r,{t,k:k+1,body:baseline.body,turret:baseline.turret,direction:baseline.direction,barrel,
      slot:tips[k],name:live?label:'Lug'+tips[k],point:live?marker:baseline.point})
    if (!d) assert.equal(r.barrel,baseline.barrel)
    if (d<0) assert.notEqual(barrel[1],f(vector(baseline.barrel)[1]-s))
  }
  assert.equal(effects.length,creates)
  assert.equal(new Set(effects.map(e=>e.effect)).size,creates)
  let max = 0
  for (const [i,e] of effects.entries()) {
    const tick = flashes[i>>3], k = (i>>1)%4, base = control.effects[i]
    const index = sampleTicks.indexOf(tick)*4+k
    const marker = delta(steps[index].point,control['motion-steps'][index].point)
    fields(e,{tick,rack:k+1,template:i%2+1,slot:tips[k],effect:base.effect,baseline:base.effect,
      goal:goal(tick,k+1,selected),markerDelta:marker})
    assert(+e.effect>0 && (!i||+e.effect>+effects[i-1].effect))
    for (const stream of ['lock','client']) {
      const pos = stream+'Pos', displacement = delta(e[pos],base[pos])
      const error = Math.max(...marker.map((v,j)=>Math.abs(v-displacement[j])))
      assert(error<=.01)
      fields(e,{[stream+'Delta']:displacement,[stream+'Error']:error,[stream+'Ticks']:21,[stream+'Particles']:7})
      if (!+e.goal) assert.equal(e[pos],base[pos])
      max = Math.max(max,error)
    }
    assert.deepEqual(delta(e.lockPos,e.clientPos).map(v=>Math.round(v*100)),[0,tick===16?0:1,0])
  }
  fields(m,{maxError:live?max:'-'})
}

test('each slider moves only its barrel and new marker, with separate lockstep and client placements',()=>{
  for (const g of study('motion')) motion(g)
  assert.equal(Math.max(...rows('effects').map(e=>+e.lockError)),.00006866455078125)
})

function selectors({run,births,queries,consumers,induced,'ordinary-misses':misses,'selector-errors':errors,
  'writer-faults':faults,'native-projectiles':requests}) {
  const q = one(queries), live = candidate(run)
  const kind = run.kind==='combat'?'automatic':run.kind==='death'?'death':'induced'
  const direct = consumers.filter(r=>r.t100!=='-')
  fields(q,{error:errors.length,miss:sum(misses,'count'),invalid:0,t100:direct.length,otherConsumers:consumers.length-direct.length})
  const counters = ['hit','miss','error','special','present','count','callback','absent','invalid']
  assert.equal(+q.total,counters.reduce((s,k)=>s+ +q[k],0))
  for (const list of [consumers,errors,requests]) {
    const ids = ordinals(list)
    assert(ids.every((id,i)=>id>(ids[i-1]??0) && id<=+q.total))
  }
  for (const r of consumers) {
    const key = one(keys.filter(k=>k.unit===r.unit && k.selector===r.selector))
    const actor = one(births.filter(b=>b.model===key.model))
    const exact = key.api===r.api
    fields(r,{scope:'playback',kind,entity:actor.id,arg:key.arg,rule:key.rule,type:key.kind,t100:exact?key.group:'-',
      slot:live?results.find(t=>t.selector===r.selector).reference_index:'-',status:live?'hit':'error'})
    if (!exact) {
      assert(live)
      assert.equal(r.api,key.group==='3'?'cfunc_CreateEmitterAtBoneL':'cfunc_UnitWeaponCreateProjectileL')
    }
  }
  const additional = consumers.filter(r=>r.api==='cfunc_UnitWeaponCreateProjectileL')
  const named = requests.filter(r=>keys.some(k=>k.selector===r.selector))
  assert.deepEqual(ordinals(additional),ordinals(named))
  for (const [i,r] of named.entries()) fields(additional[i],{unit:r.unit,selector:r.selector,slot:r.slot,status:r.status})
  const events = []
  if (run.kind==='motion') for (const tick of flashes) racks.forEach((label,k)=>events.push([tick,label,tips[k]]))
  const isolated = {cannon:['ParticleGun',32],aa:['AAGun',38],light:['light',26]}[name(run)]
  if (isolated) events.push([8,...isolated])
  assert.equal(induced.length,events.length)
  const calls = []
  for (const [i,[tick,label,index]] of events.entries()) {
    const selector = slot(births[0].unit,index)[0], templateCount = label==='light'?0:2
    const observedCalls = live && templateCount?2:1
    fields(induced[i],{tick,label,selector,slot:index,templateCount,liveProtected:live?'success':'error',observedCalls})
    calls.push(...Array(observedCalls).fill(selector))
  }
  if (kind==='induced') assert.deepEqual(direct.map(r=>r.selector),calls)
  const failed = consumers.filter(r=>r.status==='error')
  const known = errors.filter(e=>keys.some(k=>k.selector===e.selector))
  assert.deepEqual(ordinals(known),ordinals(failed))
  for (const [i,r] of known.entries()) fields(failed[i],{unit:r.unit,selector:r.selector,api:r.api})
  if (kind==='automatic' && live)
    assert.deepEqual(direct.map(r=>r.selector),named.flatMap(r=>[r.selector,r.selector]))
  if (run.kind==='light'||kind==='death') {
    const leg = run.kind==='light'||run.seed==='9821'
    assert.equal(direct.length,Number(leg))
    assert.equal(consumers.length,leg?(live?6:1):0)
  }
  assert.equal(faults.length,kind==='induced'?0:errors.length)
  for (const [i,e] of errors.entries()) {
    const {unit,model} = births[0]
    fields(e,{unit,model:model.split('/').at(-1),arg:2,rule:'extended',kind:'string',result:'error',
      api:unit==='ura0104'?'cfunc_CreateLightParticleL':'cfunc_CreateAttachedEmitterL',
      context:kind==='induced'?'induced':'autonomous'})
    if (kind==='induced') fields(e,{selector:calls[i]})
    else {
      const w = faults[i]
      fields(w,{selector:e.selector})
      digest(w.trace)
      assert(+w.afterSample>=8 && +w.afterSample<=218 && +w.line>+(faults[i-1]?.line??0))
    }
  }
}

test('the seven T100 keys retain their playback scope, exact APIs, protected returns and autonomous faults',()=>{
  for (const g of all) selectors(g)
  const q = rows('queries')
  assert.deepEqual(['total','t100','otherConsumers','miss','error'].map(k=>sum(q,k)),[158245,353,58,13,102])
  for (const induced of [true,false]) for (const side of ['33','34']) {
    const calls = rows('consumers').filter(r=>(r.kind==='induced')===induced && r.trial.endsWith(side) && r.t100!=='-')
    assert.deepEqual(new Set(calls.map(r=>r.t100)),new Set(keys.map(r=>r.group)))
  }
  const faults = rows('writer-faults')
  assert.equal(faults.length,19)
  assert.deepEqual(faults.filter(r=>r.trial.endsWith('34')).map(r=>r.selector),['Torpedo_L',
    ...[1,2,3,4].map(k=>'AA_Turret0'+k+'_Muzzle02'),'Front_Left_Leg01_B02','Char04','Front_Left_Leg01_B02'])
  assert.deepEqual(all[38]['writer-faults'].map(r=>r.selector),['AA_Barrel_L02','CannonBarrel_L','Torpedo_L'])
  for (const group of [all[38],all[39]]) assert(+group['writer-faults'].at(-1).afterSample>=71)
  const signatures = Object.groupBy(faults,r=>r.trial.includes('death')?r.trial.slice(-2):'combat')
  for (const group of Object.values(signatures)) assert.equal(new Set(group.map(r=>r.trace)).size,1)
  assert.equal(new Set(faults.map(r=>r.trace)).size,3)
})

const weapons = {
  AAAutocannon:[17,[57],10,77],EMPCannon:[24,[58],10,49],
  ParticleGun:[13,[31,32],11,218],AAGun:[17,[36,37,39,38],10,73],
  PlasmaLeft:[14,[91],10,49],PlasmaRight:[25,[119],10,49],
  ...Object.fromEntries(racks.map((r,i)=>[r,[[21,20,22,23][i],[tips[i]],i<2?10:22,i<2?21:218]]))
}

function combat({run,births,combat,aim,directions,roles,pools,queries,
  'native-projectiles':requests,'projectile-births':projectiles,'after-cap':later}) {
  const [unit,target,mode] = name(run).split('-'), auto = mode==='auto'
  const [,labels,old,next] = attacks[unit+'-'+target]
  const [shots,extra,hits,last] = auto && candidate(run) && next ? next : old
  const result = one(combat)
  fields(result,{requests:auto?shots:0,extra:auto?extra:0,hits:auto?hits:0,last:auto?last:births[1].hp,
    effects:queries[0].t100,errors:run.errors,shared:2,after:0,noUpdate:0})
  assert.equal(requests.length,+result.requests)
  for (const r of requests) fields(r,{unit,model:unit+'_lod0.scm',arg:2,rule:'extended',type:'string',
    selector:slot(unit,r.slot)[0],status:'hit'})
  assert.deepEqual(aim.map(r=>r.label),labels)
  assert.deepEqual(directions.map(r=>r.label),auto?labels:[])
  for (const [i,r] of aim.entries()) {
    const [index,cycle,first,end] = weapons[r.label]
    const sequence = requests.map(p=>+p.slot).filter(k=>cycle.includes(k))
    assert(sequence.every((k,j)=>k===cycle[j%cycle.length]))
    fields(r,{requests:sequence.length,successful:sequence.length,sequence:sequence.length?sequence:'-',other:0,
      first:auto?first:'-',last:auto?end:'-',targetTicks:auto?end-first+1:0,different:auto?end-first:0,firstAngle:auto?first+1:'-'})
    if (!auto) { fields(r,{h:'-',p:'-'}); continue }
    const d = directions[i]
    fields(d,{slot:index,bone:slot(unit,index)[0],tick:r.firstAngle})
    for (const body of [d.holdBody,d.autoBody]) {
      const [w,x,y,z] = vector(body)
      assert(x===0 && z===0 && Math.abs(w*w+y*y-1)<1e-6)
    }
    assert(Math.abs(r.h)<=Math.PI && Math.abs(r.p)<=Math.PI/2 && +d.autoY!==+d.holdY)
    assert(Math.abs(+d.autoY-Math.sin(+r.p))<.001)
    if (racks.includes(r.label)) assert.equal(sequence.length,Number(candidate(run)))
  }
  const unassigned = requests.length-sum(aim,'requests')
  fields(result,{unassigned})
  assert.equal(unassigned,unit==='urs0201' && target==='air' && auto ? candidate(run)?26:1 : 0)
  if (unassigned) assert(requests.slice(-unassigned).every((r,i)=>+r.slot===31+i%2))
  const pool = name(run)==='urs0201-land-auto' && candidate(run)
  const grouped = projectiles.filter(r=>r.t==='31' && r.id.startsWith('100'))
  assert.equal(grouped.length,pool?3:1)
  if (pool) fields(one(pools),{tick:31,familyOwner:100,ids:grouped.map(r=>r.id),observed:3,shared:1,extra:2})
  else assert.equal(pools.length,0)
  assert.equal(projectiles.length,2+ +result.extra)
  assert.equal(projectiles.filter(r=>r.id==='10100000'&&r.t==='31').length,1)
  for (const [i,r] of projectiles.entries()) {
    assert.match(r.id,/^10[01][0-9a-f]{5}$/)
    assert.match(r.dig,/^[0-9a-f]{16}$/)
    assert(+r.t>=+(projectiles[i-1]?.t??8) && +r.updates>0 && +r.t+ +r.updates<=221)
    assert(!projectiles.slice(0,i).some(p=>p.id===r.id && +p.t+ +p.updates>+r.t))
    const shared = r.t==='31', sameId = shared && ['10000000','10100000'].includes(r.id)
    fields(r,{sameId,first:r.t,later:r.updates==='1'?'-':+r.t+1,status:shared?pool&&grouped.includes(r)?'pooled':'shared':'extra'})
    if (!shared) assert(r.id.startsWith('100'))
  }
  const single = projectiles.filter(r=>r.updates==='1')
  assert.deepEqual(single.map(r=>r.t),name(run)==='ura0104-land-auto'?['47']:[])
  fields(result,{firstExtra:projectiles.find(r=>r.status==='extra')?.t??'-',next:+result.extra-single.length})
  const beats = pool?[221,221,231,231]:unassigned===26?[227,227]:[]
  assert.deepEqual(later.map(r=>+r.beat),beats)
  assert.equal(requests.length,+result.extra+later.length)
  for (const [i,r] of later.entries()) {
    fields(r,{cap:220,firstUpdate:r.beat})
    assert.match(r.creationDigest,/^[0-9a-f]{16}$/)
    assert.match(r.id,/^100[0-9a-f]{5}$/)
    assert(!later.slice(0,i).some(p=>p.id===r.id))
    for (const [j,key] of ['lastClean','lastSampled','lastObserver'].entries())
      assert(+r[key]>=+r.beat && +r[key]<+roles[j+1].packets)
  }
}

test('hold, autonomous aim, native requests, shared births and later creations stay distinct',()=>{
  for (const g of study('combat')) combat(g)
})

const hitRange = hits => ({hits:hits.length,firstHit:hits[0]?.tick??'-',lastHit:hits.at(-1)?.tick??'-'})
const deathStrings = [
  'Char01=6,Front_Right_Leg03_B02=-','Char01=6,Front_Right_Leg03_B02=26,Front_Left_Leg01_B02=-',
  'Front_Left_Leg03_B02=29,Char04=-','Front_Left_Leg01_B02=-','Char02=4,Char03=5,Front_Left_Leg03_B02=29,Char03=5'
]

function damage({run,births,hits,losses,combat,death,'target-layers':layers,'writer-faults':faults}) {
  const killed = run.kind==='death', result = one(killed?death:combat), victim = births[killed?0:1]
  fields(result,{...hitRange(hits),victim:victim.id,hp:victim.hp,lastTick:killed?55:218,sourceHits:hits.length,
    losses:losses.length,matched:losses.length,firstLoss:losses[0]?.t??'-',last:losses.at(-1)?.to??victim.hp,
    killed:killed?32:'-',zero:killed?33:'-',gone:killed?56:'-'})
  for (const [i,h] of hits.entries()) {
    fields(h,{victim:victim.id,source:births[killed?1+i%2:0].id})
    const prior = hits[i-1]
    assert(+h.tick>=+(prior?.tick??8) && +h.tick<+result.lastTick && +h.seq>(prior?.tick===h.tick?+prior.seq:0))
  }
  const callbacks = Object.values(Object.groupBy(hits,h=>h.tick))
  assert.equal(callbacks.length,losses.length)
  for (const [i,l] of losses.entries()) {
    const group = callbacks[i]
    fields(l,{t:+group[0].tick+1,from:losses[i-1]?.to??victim.hp,events:group.map(h=>h.tick+'@'+h.source),matched:true})
    assert(+l.from>+l.to && +l.to>=0)
  }
  if (killed) {
    const index = run.seed==='9821'?Number(candidate(run)):+run.seed-9820
    fields(result,{stringSequence:deathStrings[index],other:1,hits:8,firstHit:23,lastHit:32,last:0})
    const missing = result.stringSequence.split(',').filter(s=>s.endsWith('=-')).map(s=>s.slice(0,-2))
    assert.deepEqual(faults.map(r=>r.selector),missing)
    return
  }
  const air = victim.layer==='Air', water = births[0].unit==='urs0201'
  const hp = t => losses.filter(l=>+l.t<=t).at(-1)?.to??victim.hp
  assert.equal(layers.length,air?2:1)
  for (const [i,r] of layers.entries()) {
    const first = i?71:8, last = air&&!i?70:218
    const group = hits.filter(h=>+h.tick>=first && +h.tick<=last)
    fields(r,{...hitRange(group),id:victim.id,unit:victim.unit,first,last,firstHP:hp(first),lastHP:hp(last),
      layer:i?water?'Water':'Land':victim.layer})
    if (air) assert.equal(group.length,Boolean(i)===water?hits.length:0)
  }
  if (air && water && hits.length) fields(one(losses),{t:72,from:500,to:480})
}

test('shooter callbacks account for each health drop on the preceding layer, including death and the water transition',()=>{
  for (const g of [...study('combat'),...study('death')]) damage(g)
})

test('the screened rejection ledger covers all four protected callers and the nine actor mutations',()=>{
  const ledger = rows('mutations')
  const wanted = [
    ['swap_rest_coincident_markers',18],['delay_first_step_one_tick',18],['remove_one_sibling',18],
    ['lose_one_emitter',18],['misplace_client_emitter',18],['substitute_hook',7],['observer_as_writer',44],
    ['induced_as_automatic',18],['wrong_autonomous_source',44]
  ]
  for (const id of [15,57,59,61])
    for (const key of ['change_caller','nearby_fault','extra_traceback','extra_frame','nearby_startup_fault'])
      wanted.push([key,id])
  assert.equal(ledger.length,wanted.length)
  for (const [i,[key,id]] of wanted.entries()) fields(ledger[i],{test:key,trial:runs[id-1].trial,outcome:'rejected'})
})

test('the joins reject altered receipts, caller labels, timings and missing observations',()=>{
  for (const [id,verify,change] of [
    [3,admission,g=>g.run.sampled=g.run.match],[5,admission,g=>g.startup[0].control=g.startup[1].control],
    [7,admission,g=>g.reports[1].prior='49'],[8,admission,g=>g.reports[2].digest=g.reports[1].digest],
    [15,admission,g=>g.protected[1].signature=g.protected[0].signature],
    [57,admission,g=>g.startup[0].secondFault='85'],[59,admission,g=>g.roles[1].warnings='8'],
    [61,admission,g=>g.protected[0].strictLine='83'],[7,transport,g=>g.cargo[2].hook=g.cargo[1].hook],
    [8,transport,g=>g.carriage[4].status=g.carriage[3].status],
    [18,motion,g=>g['motion-steps'].slice(12,14).forEach((r,i)=>r.point=all[17]['motion-steps'][13-i].point)],
    [18,motion,g=>g['motion-steps'][12].barrel=g['motion-steps'][8].barrel],
    [18,motion,g=>g['motion-steps'].splice(13,1)],[18,motion,g=>g.effects.pop()],
    [18,motion,g=>g.effects[8].clientPos=g.effects[0].clientPos],[18,selectors,g=>g.consumers[0].kind='automatic'],
    [44,selectors,g=>g.consumers[0].scope='writer'],[44,damage,g=>g.hits[0].source=g.hits[0].victim],
    [36,combat,g=>g.pools[0].extra='3'],[36,combat,g=>g['after-cap'][0].beat='220'],
    [40,damage,g=>g['target-layers'][0].last='71'],[50,damage,g=>g.death[0].stringSequence='26']
  ]) {
    const modified = structuredClone(all[id-1])
    change(modified)
    assert.throws(()=>verify(modified,id-1),assert.AssertionError)
  }
})
