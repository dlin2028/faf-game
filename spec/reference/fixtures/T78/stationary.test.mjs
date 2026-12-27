import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import test from 'node:test'

const one = rows => {
  assert.equal(rows.length,1)
  return rows[0]
}
const columns = (row,keys) => keys.split(' ').map(k=>row[k])
const sha = (lines,eol='\n') => createHash('sha256').update(lines.map(l=>l+eol).join('')).digest('hex')

function table(name) {
  const here = !name.startsWith('../')
  const file = new URL((here?'stationary-':'')+name+'.tsv',import.meta.url)
  const [header,...rows] = readFileSync(file,'utf8').replace(/\r?\n$/,'').split(/\r?\n/)
  const keys = header.split('\t')
  assert.equal(new Set(keys).size,keys.length)
  return rows.map(row=>{
    const values = row.split('\t')
    assert.equal(values.length,keys.length,name)
    return Object.fromEntries(keys.map((k,i)=>{
      const value = values[i]
      if (here) assert.match(value,/^[\w,.-]+$/)
      const optional = ['observations_sha256','selected_sha256','other_sha256'].includes(k)
      if (k.endsWith('sha256')&&!(optional&&value==='-')) assert.match(value,/^[a-f0-9]{64}$/)
      return [k,value]
    }))
  })
}

const pins = Object.fromEntries(table('inputs').map(r=>[r.item,r.sha256]))
const readers = table('readers')
const files = table('streams')
const effects = table('effects')
const objects = table('objects')
const poses = table('poses')
const earlier = name => table('../T76/identity-'+name)
const names = ['states','checks','views','entries','registry']
const digests = r => names.map(k=>r[k+'_sha256'])
const profile = id => one(files.filter(r=>r.profile===id))
const effect = (wave,label) => one(effects.filter(r=>r.wave===wave&&r.trial===label))
const actors = {
  UEB0304:{wave:'final1',pass:'03G',keys:['5ff00002'],trials:['S01','S02','S01b'],match:'S02',end:71},
  URB4201:{wave:'final3',pass:'02B',keys:['50000008','5ff00003'],trials:['S03','S04','S09'],match:'S09',end:62},
  XRB2308:{wave:'final3',pass:'02G',keys:['00000061'],trials:['S05','S06','S07','S08'],match:'S06',end:64}
}
const refs = ['final1','final2','final3']
const expected = refs.flatMap((w,i)=>[[w,'R','R'+(i+1),'-'],[w,'C12','C'+(i+1),'-']])
for (const [unit,a] of Object.entries(actors)) for (const label of [unit,...a.trials]) {
  expected.push([a.wave,label,label===a.match?'R'+a.wave.at(-1):label.replace(/b$/,''),unit])
}

test('the reference, C12 and original isolated passes repeat T06 and T76',()=>{
  const prior = Object.fromEntries(earlier('inputs').map(r=>[r.name,r.sha256]))
  assert.equal(table('inputs').length,26)
  assert.equal(new Set(Object.values(pins)).size,26)
  for (const k of ['reader','manifest','terrain','save','descriptor','script','uea0001']) assert.equal(pins[k],prior[k])
  for (let j=1;j<=9;j++) assert(pins['S0'+j])
  const samples = table('../T06/samples')
  for (const wave of refs) {
    assert.equal(pins[wave],one(table('../T06/runs').filter(r=>r.test===wave)).replay_sha256)
    const s = samples.filter(r=>r.test===wave)
    assert.equal(s.length,61)
    assert.deepEqual(columns(effect(wave,'R'),'state5 state60 check0 check50'),[s[5].state,s[60].state,s[0].native,s[50].native])
    for (const [trial,provider] of [['R','R'],['C12','C']]) {
      const old = one(earlier('streams').filter(r=>r.wave===wave&&r.series==='1'&&r.provider===provider))
      const row = one(readers.filter(r=>r.wave===wave&&r.trial===trial&&r.role==='plain'))
      assert.deepEqual(digests(profile(row.profile)),digests(old))
      assert.equal(row.receipt_sha256,old.receipt_sha256)
    }
  }
  for (const [unit,a] of Object.entries(actors)) {
    const src = one(table('../T76/interventions-files').filter(r=>r.test===a.wave&&r.label===a.pass.at(-1)))
    assert.equal(src.file,unit.toLowerCase()+'_lod0.scm')
    assert.equal(pins[unit],src.sha256)
    const original = one(table('../T76/interventions-streams').filter(r=>r.test===a.wave&&r.pass===a.pass))
    assert.deepEqual(digests(profile(unit)),digests(original))
  }
})

test('two faulted observers and one truncated observer are excluded, even with matching checks',()=>{
  assert.equal(readers.length,40)
  assert.equal(files.length,16)
  assert.equal(effects.length,19)
  assert.equal(new Set(readers.map(r=>r.receipt_sha256)).size,38)
  for (const [wave,label,code,model] of expected) {
    const i = +wave.at(-1)
    const rows = readers.filter(r=>r.wave===wave&&r.trial===label)
    const retry = i===3&&model==='-'
    assert.deepEqual(rows.map(r=>r.role),retry?['plain','observer','retry']:['plain','observer'])
    const e = effect(wave,label)
    assert.deepEqual([e.model,e.profile],[model,code])
    for (const r of rows) {
      const ordinary = r.role==='plain'
      const fault = retry&&r.role==='observer'
      const cut = label==='S01'&&!ordinary
      const qualification = ordinary?'plain':fault?'fault':cut?'short':'accepted'
      const script = ordinary?'script':i===3?(fault?'first3':'retry3'):'watch'+i
      assert.equal(r.qualification,qualification)
      assert.equal(r.script,script)
      assert(pins[script])
      assert.equal(r.observations_sha256==='-',qualification!=='accepted')
      assert.equal(r.profile,cut?'S01x':code)
      const s = profile(r.profile)
      assert.deepEqual(columns(s,'states checks views entries registry').map(Number),
        [[73,73,64][i-1],2,[74,74,65][i-1]-Number(cut),[19468,18866,18380][i-1]-286*Number(cut),5334])
      assert.equal(s.registry_sha256,profile('R1').registry_sha256)
      const mismatches = Number(i!==3&&e.check50!==effect(wave,'R').check50)
      assert.deepEqual(columns(r,'exit ended mismatches crash'),[String(mismatches),'False',String(mismatches),'False'])
      assert.deepEqual(columns(r,'warnings checksum_warnings tracebacks faults').map(Number),
        [8+mismatches+Number(fault),mismatches,1+Number(fault),Number(fault)])
      const n = [102,104,111][i-1]
      const ops = label==='R'?[n,0,0,0]:label==='C12'?[0,n-1,0,1]:[n-1,0,1,0]
      assert.equal(+r.package_ops,[9705,9659,9746][i-1])
      assert.deepEqual(columns(r,'reference_ops base_ops staged_ops overlay_ops').map(Number),ops)
      assert.deepEqual([+r.objects,+r.missing],ordinary?[0,0]:fault?[11,0]:[[28,0],[10,0],[19,5]][i-1])
      assert.equal(s.checks_sha256,sha(['0 '+e.check0,'50 '+e.check50],'\r\n'))
    }
  }
  for (const key of names) assert.equal(profile('S01')[key+'_sha256']===profile('S01x')[key+'_sha256'],!['views','entries'].includes(key))
  for (const role of ['plain','observer']) {
    const attempts = readers.filter(r=>r.role===role&&['S01','S01b'].includes(r.trial))
    assert.equal(attempts[0].receipt_sha256,attempts[1].receipt_sha256)
  }
  assert.equal(readers.filter(r=>r.qualification==='accepted').length,18)
  assert.equal(readers.filter(r=>r.exit==='1').length,10)
})

function expand(text) {
  if (text==='-') return []
  return text.split(',').flatMap(range=>{
    const [lo,hi=lo] = range.split('-').map(Number)
    return Array.from({length:hi-lo+1},(_,i)=>i+lo)
  })
}

test('all plain changed keys and intervals reconcile with the prior C12 screen',()=>{
  const archive = earlier('keys')
  for (const r of effects) {
    const {wave,trial,model} = r
    const a = actors[model]
    const ref = effect(wave,'R')
    const differs = trial==='C12'||(a&&a.match!==trial)
    const keys = []
    if (differs) for (const k of archive.filter(k=>k.wave===wave)) {
      if (a&&!(k.lane==='e'&&a.keys.includes(k.id_hex))) continue
      for (const tick of [...expand(k.C_R),...expand(k.C_R_later)]) keys.push([tick,k.lane,k.id_hex])
    }
    keys.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])||a[2].localeCompare(b[2]))
    assert.equal(sha(keys.map(row=>row.join(' '))),r.keys_sha256)
    const live = keys.filter(row=>row[0]<=60).length
    const later = keys.length-live
    assert.deepEqual([+r.differences,+r.later_differences],[live,later])
    const third = a&&differs&&trial!==model
    assert.deepEqual([+r.third,+r.later_third],third?[live,later]:[0,0])
    const lastState = wave==='final3'?63:72
    const end = a?.end??lastState+1
    const changed = ['5-60','61-'+Math.min(lastState,end),'5-60','61-'+end]
    assert.deepEqual(columns(r,'states later_states views later_views'),differs?changed:['-','-','-','-'])
    assert.equal(r.check0,ref.check0)
    for (const k of ['state5','state60','check50']) assert.equal(r[k]!==ref[k],Boolean(differs))
    if (a) {
      const base = effect(wave,model)
      assert.equal(r.other_sha256,base.other_sha256)
      assert.notEqual(r.other_sha256,'-')
      assert.notEqual(r.selected_sha256,'-')
      if (trial!==model) assert.notEqual(r.selected_sha256,base.selected_sha256)
      if (trial==='S01b') assert.equal(r.selected_sha256,effect(wave,'S01').selected_sha256)
    } else assert.deepEqual([r.selected_sha256,r.other_sha256],['-','-'])
  }
  for (const [unit,a] of Object.entries(actors)) {
    const variants = [unit,...a.trials.filter(t=>t!=='S01b')].map(t=>effect(a.wave,t))
    for (const key of ['selected_sha256','state5','state60','check50']) assert.equal(new Set(variants.map(r=>r[key])).size,variants.length)
  }
})

const lookup = new Map()
const refKey = (wave,trial,id,tick) => [wave,trial,id,tick].join('/')
const pose = (wave,trial,id,tick) => lookup.get(refKey(wave,trial,id,tick))??lookup.get(refKey(wave,'R',id,tick))
const ticks = [5,8,43,50]
const schedule = (w,t) => w==='final1'?[82,1609564162,81,1342177281,1342177282,1342177283,1342177284]:
  w==='final2'?(t<43?[83,1342177284]:[83,1342177284,125]):[67,1342177288,1609564163,97,268435456,96]
const accepted = readers.filter(r=>r.qualification==='accepted')
for (const p of poses) {
  assert(accepted.some(r=>r.wave===p.wave&&r.trial===p.trial))
  const value = columns(p,'x y z qw qx qy qz')
  assert(value.every(n=>Number.isFinite(Number(n))))
  for (const t of p.ticks.split(',')) {
    const key = refKey(p.wave,p.trial,p.id,t)
    assert(!lookup.has(key))
    assert(objects.some(r=>r.wave===p.wave&&r.id===p.id&&r.tick===t&&r.status==='present'))
    lookup.set(key,value)
  }
}

test('all 369 accepted world poses and 55 explicit absences reconstruct the observation digests',()=>{
  const plan = refs.flatMap(w=>ticks.flatMap(t=>schedule(w,t).map(id=>[w,t,id])))
  assert.deepEqual(objects.map(r=>[r.wave,+r.tick,+r.id]),plan)
  let present = 0, absent = 0
  for (const r of accepted) {
    const entries = objects.filter(o=>o.wave===r.wave)
    const rows = entries.map(o=>{
      const values = pose(r.wave,r.trial,o.id,o.tick)
      if (o.status==='missing') {
        absent++
        assert.equal(values,undefined)
        assert(Object.values(o).slice(4).every(s=>s==='-'))
      } else {
        present++
        assert.equal(o.status,'present')
        assert.equal(values.length,7)
        if (r.trial!=='R'&&lookup.has(refKey(r.wave,r.trial,o.id,o.tick)))
          assert.notDeepEqual(values,pose(r.wave,'R',o.id,o.tick))
      }
      return [...Object.values(o).slice(1),...(values??Array(7).fill('-'))].join('\t')
    })
    assert.equal(sha(rows),r.observations_sha256)
    if (r.trial==='R') continue
    const a = actors[effect(r.wave,r.trial).model]
    if (!a) continue
    const differences = entries.filter(o=>lookup.has(refKey(r.wave,r.trial,o.id,o.tick)))
    const expected = r.trial===a.match?[]:ticks.slice(1).flatMap(t=>a.keys.map(k=>[t,Number.parseInt(k,16)]))
    assert.deepEqual(differences.map(o=>[+o.tick,+o.id]),expected)
    if (r.trial===a.match) assert.equal(r.observations_sha256,one(accepted.filter(s=>s.wave===r.wave&&s.trial==='R')).observations_sha256)
    if (r.trial===effect(r.wave,r.trial).model)
      for (const o of differences) assert.deepEqual(pose(r.wave,r.trial,o.id,o.tick),pose(r.wave,'C12',o.id,o.tick))
  }
  assert.deepEqual([present,absent],[369,55])
})

test('the actor links repeat T76 at every shared tick, including the late aircraft',()=>{
  const links = earlier('objects')
  const identity = 'unit registered parent parent_unit parent_registered launcher launcher_unit launcher_registered enabled'
  let shared = 0
  for (const r of objects) {
    const old = links.filter(o=>o.wave===r.wave&&o.tick===r.tick&&o.id===r.id)
    if (old.length) {
      assert.deepEqual(columns(r,identity),columns(one(old),identity))
      shared++
    }
  }
  assert.equal(shared,20)
  for (const [id,unit,scale] of [[82,'ueb0304','0.0700000003'],[67,'urb4201','0.100000001'],[96,'xrb2308','0.0700000003']]) {
    const actor = objects.filter(r=>+r.id===id&&r.status==='present')
    assert.equal(actor.length,id===96?1:4)
    for (const r of actor) assert.deepEqual([r.unit,r.registered,r.scale],[unit,unit,scale])
  }
})

test('the rotation control, turret adjustment and replacement lifetime distinguish the three effects',()=>{
  const factory = trial => pose('final1',trial,1609564162,8)
  assert.deepEqual(factory('UEB0304'),['16','16','80.3499985','1','0','0','0'])
  assert.deepEqual(factory('S01b'),['16','16.3500004','80',...factory('R').slice(3)])
  assert.deepEqual(factory('S02'),['16.0000172','16.5247498','80','0.707106829','-0.707106829','0','0'])
  const turret = trial => pose('final3',trial,1342177288,8)
  const bits = v => new Uint32Array(new Float32Array([+v]).buffer)[0]
  assert.deepEqual(turret('S03').slice(0,3),turret('R').slice(0,3))
  assert.notDeepEqual(turret('S03').slice(3),turret('R').slice(3))
  assert.deepEqual(turret('S04').slice(0,6),turret('R').slice(0,6))
  assert.equal(bits(turret('R')[6])-bits(turret('S04')[6]),1)
  const history = id => objects.filter(o=>o.wave==='final3'&&+o.id===id)
  assert.deepEqual(history(96).map(r=>r.status),['present','missing','missing','missing'])
  assert.deepEqual(history(268435456).map(r=>r.status),['present','present','missing','missing'])
  assert.deepEqual(history(268435456).slice(0,2).map(r=>[r.launcher,r.launcher_unit]),Array(2).fill(['97','xrb2309']))
  assert.deepEqual(history(97).map(r=>r.parent),['268435456','268435456','97','97'])
  for (const t of ticks) {
    for (const trial of ['R','URB4201','S03','S04','S09'])
      assert.deepEqual(pose('final3',trial,1342177288,t),pose('final3',trial,1609564163,t))
    for (const trial of ['XRB2308','S05','S06','S07','S08']) {
      const r = pose('final3','R',97,t), p = pose('final3',trial,97,t)
      assert.deepEqual(p.slice(0,3),r.slice(0,3))
      assert.equal(p.join()===r.join(),t===5||trial==='S06')
    }
  }
})
