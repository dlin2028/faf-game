import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = path => readFileSync(new URL(path,import.meta.url),'utf8')
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const digest = (rows,eol='\n') => hash(rows.map(r=>r+eol).join(''))
const one = rows => {
  assert.equal(rows.length,1)
  return rows[0]
}
const columns = (row,names) => names.split(' ').map(k=>row[k])

function table(name) {
  const [header,...lines] = read(name+'.tsv').replace(/\r?\n$/,'').split(/\r?\n/)
  const keys = header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return lines.map(line=>{
    const values = line.split('\t')
    assert.equal(values.length,keys.length,name)
    return Object.fromEntries(keys.map((key,i)=>{
      const value = values[i]
      if (!name.startsWith('../')) assert.match(value,/^[a-zA-Z0-9_,.-]+$/)
      const missing = ['trajectory_sha256','observations_sha256'].includes(key)&&value==='-'
      if (key.endsWith('sha256')&&!missing) assert.match(value,/^[a-f0-9]{64}$/)
      return [key,value]
    }))
  })
}

const local = name => table('launch-'+name)
const earlier = name => table('../T76/identity-'+name).filter(r=>r.wave==='final3')
const inputs = Object.fromEntries(local('inputs').map(r=>[r.item,r.sha256]))
const fields = local('fields')
const readers = local('readers')
const files = local('streams')
const effects = local('effects')
const gates = local('gates')
const shots = table('shots')
const controls = [25,26,27,28,29,30]
const profile = id => one(files.filter(r=>r.profile===id))
const effect = id => one(effects.filter(r=>r.profile===id))
const at = (field,trial) => gates.filter(g=>g.field===field&&g.trial===trial)
const ids = earlier('objects').filter(r=>r.launcher_registered==='urb0304')
const p1 = shots.filter(r=>r.field==='fixed'&&r.proposal==='P1')
const slots = p1.map(r=>25+2*(81-Number(r.z))+Number(+r.x<16))
const patterns = {
  fixed:{R:'N01',C12:'N02',S30:'N03',P1:'N04',P2:'N01',P3:'N01',P4:'N01',
    full30:'N05',full2a:'N06',full2:'N06',full3:'N06',full4:'N06'},
  east:{R:'N07',P2:'N08',P3:'N07',P4:'N07'},
  west:{R:'N09',P2:'N10',P3a:'N09',P3:'N09',P4:'N09'},
  oblique:{R:'N12',P2:'N13',P3:'N14',P4:'N15'}
}

test('the fixed controls repeat T06 and T76, including both measured checks',()=>{
  const pins = Object.fromEntries(table('../T76/identity-inputs').map(r=>[r.name,r.sha256]))
  const record = one(table('../T06/runs').filter(r=>r.test==='final3'))
  for (const key of ['reader','manifest','terrain','save','descriptor','uea0001']) assert.equal(inputs[key],pins[key])
  assert.equal(inputs.replay,record.replay_sha256)
  assert.equal(inputs.residual_names,one(earlier('names')).names_sha256)
  assert.equal(fields[0].plain_sha256,pins.script)
  assert.deepEqual(Object.keys(inputs),['reader','manifest','replay','terrain','save','descriptor',
    'uea0001','S30','P1','P2','P3','P4','residual_names','package_operations','residual_operations'])
  assert.equal(local('inputs').length,15)
  assert.equal(new Set(Object.values(inputs)).size,15)
  const samples = table('../T06/samples').filter(r=>r.test==='final3')
  assert.equal(samples.length,61)
  assert.deepEqual(columns(effect('N01'),'state5 state6 state60 check0 check50'),
    [samples[5].state,samples[6].state,samples[60].state,samples[0].native,samples[50].native])
  for (const [id,series,provider] of [['N01','1','R'],['N02','1','C'],['N05','2','S']]) {
    const prev = one(earlier('streams').filter(r=>r.series===series&&r.provider===provider))
    for (const n of ['states','checks','entries','views','registry']) assert.equal(profile(id)[n+'_sha256'],prev[n+'_sha256'])
    assert(readers.some(r=>r.profile===id&&r.role==='plain'&&r.receipt_sha256===prev.receipt_sha256))
  }
})

test('the T06 residual names account for 109 reads and two maps of the same blueprint',()=>{
  const paths = table('../T06/access').filter(r=>r.provider.endsWith('.scd')&&
    (r.data_on==='*'||r.data_on.split(',').includes('final3')))
  const mapped = one(paths.filter(r=>r.operations==='map,stat'))
  const reads = paths.filter(r=>r.operations==='read,stat')
  assert.equal(mapped.vpath,'/props/defaultwreckage/defaultwreckage_prop.bp')
  assert.equal(reads.length,109)
  assert.equal(paths.length,110)
  assert.equal(digest(paths.map(r=>r.vpath).sort()),inputs.residual_names)
  assert.equal(digest(reads.map(r=>'read '+r.vpath).concat(Array(2).fill('map '+mapped.vpath)).sort()),inputs.residual_operations)
})

test('45 readers include 19 qualifying observations, one rejected observer and a repeated full P2',()=>{
  const receipts = new Map()
  assert.equal(readers.length,45)
  for (const [field,trials] of Object.entries(patterns)) for (const [trial,id] of Object.entries(trials)) {
    const full = trial.startsWith('full')
    const group = readers.filter(r=>r.field===field&&r.trial===trial)
    assert.deepEqual(group.map(r=>r.role),full?['plain']:['plain','observer'])
    const channel = full||trial==='C12'?'full':trial==='R'?'reference':'isolated'
    const model = {C12:'S30',P3a:'P3',full30:'S30',full2a:'P2',full2:'P2',full3:'P3',full4:'P4'}[trial]??trial
    const counts = {reference:[111,0,0,0],isolated:[110,0,1,0],full:trial==='full30'?[0,111,0,0]:[0,110,0,1]}
    for (const r of group) {
      const observer = r.role==='observer'
      const rejected = observer&&trial==='P3a'
      assert.equal(r.profile,rejected?'N11':id)
      assert.equal(r.model,model)
      assert.deepEqual(columns(r,'exit ended mismatches crash warnings tracebacks faults package_ops'),
        ['0','False','0','False','8','1','0','9746'])
      assert.deepEqual(columns(r,'reference_ops base_ops staged_ops overlay_ops').map(Number),counts[channel])
      assert.equal(+r.samples,observer?36:0)
      assert.equal(r.qualification,rejected?'rejected':observer?'accepted':'none')
      assert.equal(r.trajectory_sha256==='-',r.qualification!=='accepted')
      const key = [field,channel,r.role].join()
      if (receipts.has(key)) assert.equal(r.receipt_sha256,receipts.get(key))
      receipts.set(key,r.receipt_sha256)
    }
  }
  assert.equal(new Set(receipts.values()).size,18)
  assert.equal(readers.filter(r=>r.qualification==='accepted').length,19)
  assert.equal(files.length,15)
  assert.equal(effects.length,14)
  assert.equal(new Set(files.map(r=>r.entries_sha256)).size,15)
  for (const stream of files) {
    const extra = stream.profile==='N11'
    assert.deepEqual(columns(stream,'states checks views entries registry').map(Number),[64,2,extra?68:65,extra?19283:18380,5334])
    assert.equal(stream.registry_sha256,profile('N01').registry_sha256)
    const d = effect(extra?'N09':stream.profile)
    assert.equal(d.check0,effect('N01').check0)
    assert.equal(digest(['0 '+d.check0,'50 '+d.check50],'\r\n'),stream.checks_sha256)
  }
  for (const key of ['states','checks','views','entries','registry']) {
    assert.equal(profile('N09')[key+'_sha256']===profile('N11')[key+'_sha256'],!['views','entries'].includes(key))
  }
  assert.equal(effects.some(e=>e.profile==='N11'),false)
})

test('every accepted trace recovers the owner and both projectile samples in observation order',()=>{
  const old = table('owners')
  assert.deepEqual(fields.map(r=>r.field),Object.keys(patterns))
  assert.equal(new Set(fields.flatMap(f=>[f.plain_sha256,f.observer_sha256])).size,8)
  const pose = r => columns(r,'x y z qw qx qy qz scale')
  assert.deepEqual(fields.slice(0,2).map(pose),old.map(pose))
  assert.deepEqual(pose(fields[2]),['133','16','105','0.707106769','0','-0.707106769','0','0.0700000003'])
  assert.deepEqual(pose(fields[3]),['210','16','116','0.972369909','0','0.233445361','0','0.0700000003'])
  assert.deepEqual(ids.slice(0,18).map(r=>+r.tick-1),[6,10,11,16,17,23,28,32,36].flatMap(t=>[t,t]))
  assert.deepEqual(ids.slice(0,18).map(r=>+r.id-268435456),[1,2,3,4,5,6,7,8,9,10,11,12,13,14,16,17,18,19])
  assert.deepEqual(ids.slice(18).map(r=>r.id),ids.slice(0,18).map(r=>r.id))
  assert(ids.slice(18).every(r=>r.tick==='50'))
  assert.deepEqual(slots.slice(0,18),[26,25,28,27,26,25,30,29,28,27,30,29,26,25,28,27,30,29])
  assert.deepEqual(slots.slice(18),slots.slice(0,18))
  const accepted = readers.filter(r=>r.qualification==='accepted')
  assert.equal(gates.length,6*accepted.length)
  let reused = 0
  for (const {field,trial,trajectory_sha256} of accepted) {
    const owner = pose(one(fields.filter(f=>f.field===field)))
    const locations = at(field,trial)
    assert.deepEqual(locations.map(g=>+g.control),controls)
    assert.equal(new Set(locations.map(g=>g.x+' '+g.z)).size,6)
    const source = {C12:'S30',S30:'S30',P1:'P1'}[trial]??'R'
    const heights = shots.filter(r=>r.field==='fixed'&&r.proposal===source)
    const prior = shots.filter(r=>r.field===field&&r.proposal===trial)
    if (prior.length) assert.equal(prior.length,36)
    reused+=prior.length
    const body = ids.map((entity,i)=>{
      assert.equal(entity.launcher,'84')
      assert.equal(entity.launcher_unit,'urb0304')
      assert.equal(entity.parent,entity.id)
      const g = locations[slots[i]-25]
      const position = [g.x,heights[i].y,g.z,'1','0','0','0']
      if (prior.length) assert.deepEqual(columns(prior[i],'tick id x y z qw qx qy qz'),[entity.tick,entity.id,...position])
      return [entity.tick,entity.id,entity.launcher,entity.launcher_unit,entity.launcher_registered,...position,...owner].join('\t')
    })
    assert.equal(digest(body),trajectory_sha256)
  }
  assert.equal(reused,216)
  assert.equal(reused,shots.length)
})

function authored() {
  for (const name of ['sim-30/changes.jsonl','meshes.jsonl']) {
    const line = read('../../../forms/'+name).split(/\r?\n/).find(l=>l.startsWith('{"path":"/units/urb0304/urb0304_lod0.scm"'))
    if (line) return JSON.parse(line)
  }
  assert.fail('Missing sim-30 launcher design')
}

test('the six selector responses fit the same measured height change on S30 and the indicator',()=>{
  const queries = table('../T06/model-queries').filter(q=>q.api==='cfunc_EntityGetPositionL'&&
    q.model==='/units/urb0304/urb0304_lod0.scm'&&q.tests.split(',').includes('final3'))
  assert.deepEqual(queries.map(q=>+q.index).sort(),controls)
  const design = authored()
  const f = Math.fround
  const shifts = new Set()
  for (const trial of ['S30','P1']) {
    const records = shots.filter(r=>r.field==='fixed'&&r.proposal===trial)
    for (const n of controls) {
      const j = design.joints[n]
      assert.equal(j[0],one(queries.filter(q=>+q.index===n)).selector)
      assert.equal(j[1],0)
      let local = j[4]
      if (trial==='P1') {
        const level = Math.floor((n-25)/2)
        local = [n%2?0.75:-0.75,1.5+level/8,1-level].map(v=>f(v/0.07))
      }
      const [x,y,z] = local.map((v,k)=>f([16,16,80][k]+f(v*f(0.07))))
      const first = records.slice(0,18).filter((r,i)=>slots[i]===n)
      assert.equal(first.length,3)
      for (const r of first) {
        assert.deepEqual([f(+r.x),f(+r.z)],[x,z])
        shifts.add(f(+r.y)-y)
      }
    }
  }
  assert.deepEqual([...shifts],[-0.6199989318847656])
})

const eventCounts = (control,late) => {
  const born = ids.slice(0,18).filter((r,i)=>slots[i]===control).map(r=>+r.tick-1)
  return born.reduce((sum,b)=>sum+(late?4:61-b),0)
}

test('projectile differences and the remaining T76 keys recover every changed row and interval',()=>{
  const archived = earlier('keys')
  const fired = new Map(ids.slice(0,18).map((r,i)=>[BigInt(r.id).toString(16).padStart(8,'0'),slots[i]]))
  assert.equal(fired.size,18)
  const separate = {N02:'C_R',N05:'S_R',N06:'S_R'}
  const all = controls.join(',')
  const changed = {N02:all,N03:all,N04:all,N05:all,N08:all,N10:all,N13:'25,26,27,28',N14:'25,27,29',N15:'25'}
  for (const r of effects) {
    const p = r.profile
    const ref = effect(patterns[r.field].R)
    const active = controls.filter(n=>(changed[p]??'').split(',').includes(String(n)))
    assert.equal(r.controls,changed[p]??'-')
    const keys = []
    const counts = [0,0,0,0]
    for (const k of archived) {
      const projectile = fired.has(k.id_hex)
      if (projectile?!active.includes(fired.get(k.id_hex)):!separate[p]) continue
      const bucket = projectile?0:2
      for (const tail of [false,true]) {
        const text = k[(projectile?'S_R':separate[p])+(tail?'_later':'')]
        if (text==='-') continue
        const [first,last] = text.split('-').map(Number)
        if (projectile) assert.deepEqual([first,last],tail?[61,64]:[+k.birth,60])
        for (let b=first;b<=last;b++) {
          keys.push([b,k.lane,k.id_hex])
          counts[bucket+Number(tail)]++
        }
      }
    }
    keys.sort((a,b)=>a[0]-b[0]||Number.parseInt(a[2],16)-Number.parseInt(b[2],16))
    assert.equal(digest(keys.map(k=>k.join(' '))),r.keys_sha256)
    assert.equal(new Set(keys.map(k=>k[2])).size,+r.ids)
    assert.deepEqual(counts,columns(r,'projectiles later_projectiles others later_others').map(Number))
    for (const [i,late] of [false,true].entries()) assert.equal(counts[i],active.reduce((s,c)=>s+eventCounts(c,late),0))
    const first = keys[0]?.[0]
    assert.deepEqual(columns(r,'states later_states views later_views'),
      first?[first+'-60','61-63',first+'-60','61-64']:['-','-','-','-'])
    for (const b of [5,6,60]) {
      assert.match(r['state'+b],/^[0-9a-f]{16}$/)
      assert.equal(r['state'+b]!==ref['state'+b],Boolean(first&&b>=first))
    }
    assert.equal(r.check50!==ref.check50,Boolean(first))
    assert.equal(profile(p).projectiles_sha256===profile(ref.profile).projectiles_sha256,counts[0]===0)
    assert.equal(profile(p).others_sha256===profile(ref.profile).others_sha256,counts[2]===0)
  }
  assert.equal(profile('N02').projectiles_sha256,profile('N03').projectiles_sha256)
  assert.equal(profile('N05').projectiles_sha256,profile('N03').projectiles_sha256)
  assert.equal(profile('N05').others_sha256,profile('N06').others_sha256)
  assert.deepEqual([effect('N05'),effect('N06')].map(r=>columns(r,'projectiles later_projectiles others later_others').map(Number)),
    [[740,72,383,18],[0,0,383,18]])
})

test('P3 introduces one new oblique difference group and P4 restores it',()=>{
  for (const r of readers.filter(r=>r.qualification==='accepted')) {
    const ref = at(r.field,'R')
    const group = at(r.field,r.trial)
    const changed = group.filter((g,i)=>{
      const moved = g.x!==ref[i].x||g.z!==ref[i].z
      assert.equal(moved,g.updates_sha256!==ref[i].updates_sha256)
      return moved
    })
    assert.equal(changed.map(g=>g.control).join(',')||'-',effect(r.profile).controls)
  }
  const units = n => new Uint32Array(new Float32Array([+n]).buffer)[0]
  const ref = at('oblique','R')
  const diffs = trial => at('oblique',trial).map((g,i)=>[units(g.x)-units(ref[i].x),units(g.z)-units(ref[i].z)])
  assert.deepEqual(diffs('P3'),[[1,0],[0,0],[0,-1],[0,0],[-1,0],[0,0]])
  assert.deepEqual(diffs('P4'),[[1,0],[0,0],[0,0],[0,0],[0,0],[0,0]])
  for (const t of ['P2','P3']) assert.equal(at('oblique',t)[0].updates_sha256,at('oblique','P4')[0].updates_sha256)
  assert.deepEqual(controls.filter((n,i)=>at('oblique','P2')[i].updates_sha256===ref[i].updates_sha256&&
    at('oblique','P3')[i].updates_sha256!==ref[i].updates_sha256),[29])
  assert.deepEqual([eventCounts(29,false),eventCounts(29,true)],[108,12])
  assert.deepEqual(['N13','N14','N15'].map(p=>columns(effect(p),'projectiles later_projectiles').map(Number)),[[524,48],[370,36],[138,12]])
})
