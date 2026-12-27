import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const sha = (rows,eol='\r\n') => createHash('sha256').update(rows.map(r=>r+eol).join('')).digest('hex')
const one = rows => {
  assert.equal(rows.length,1)
  return rows[0]
}
const pick = (r,cols) => cols.split(' ').map(k=>r[k])
const numbers = (r,cols) => pick(r,cols).map(Number)
const seq = (lo,hi) => Array.from({length:hi-lo+1},(_,k)=>k+lo)

const read = name => readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
function table(name) {
  const [header,...lines] = read(name+'.tsv').trimEnd().split('\n')
  const fields = header.split('\t')
  assert.equal(new Set(fields).size,fields.length)
  return lines.map(line=>{
    const row = line.split('\t')
    assert.equal(row.length,fields.length,name)
    return Object.fromEntries(fields.map((key,i)=>{
      const value = row[i]
      if (!name.startsWith('../')) assert.match(value,/^[\w,-]+$/)
      if (key.endsWith('sha256')&&key!=='observations_sha256') assert.match(value,/^[a-f0-9]{64}$/)
      return [key,value]
    }))
  })
}

const waves = ['final1','final2','final3','final4']
function expand(text,lo,hi) {
  if (text==='-') return []
  const beats = []
  for (const piece of text.split(',')) {
    const [start,end=start] = piece.split('-').map(Number)
    assert.equal(piece,start===end?String(start):start+'-'+end)
    assert(start>=lo&&start<=end&&end<=hi)
    if (beats.length) assert(start>beats.at(-1)+1)
    beats.push(...seq(start,end))
  }
  return beats
}

const ordinary = k => table('ordinary-'+k)
const history = k => table('../T80/'+k)
const origin = k => table('../T76/identity-'+k)
const mapPins = rows => Object.fromEntries(rows.map(r=>[r.item,r.sha256]))
const inputs = mapPins(ordinary('inputs'))
const readers = ordinary('readers'), operations = ordinary('operations'), metadata = ordinary('metadata')
const coverage = ordinary('coverage'), keys = ordinary('keys'), states = ordinary('states')
const profiles = [...history('streams'),...ordinary('streams')]
const profile = name => one(profiles.filter(r=>r.profile===name))
const files = ['states','checks','views','entries','registry'].map(k=>k+'_sha256')
const select = (rows,wave) => rows.filter(r=>r.wave===wave)
const codes = i => ['R'+(i+1),i===3?'R4':'N'+(i+1),['N1','F2','N3','R4'][i]]
const stream = (i,role) => profile(codes(i)['RNF'.indexOf(role)])

test('fixed native digests retain the screened stream, changed lines and metadata pins',()=>{
  const pins = {
    streams:'a91860fc65d400376c5e71541644e945b62ff8075cd44ed08691a00944ed9a82',
    keys:'b1d0757216e518a0c3b9b3b4480728fda360a13e0beae3942a0ccaaf74bf89e7',
    metadata:'74d8b7abdf3471d0592e1a7a0693723962add98c9e56972166c45ac988664ede',
  }
  for (const [name,expected] of Object.entries(pins)) {
    const data = read('ordinary-'+name+'.tsv')
    assert.equal(createHash('sha256').update(data).digest('hex'),expected)
  }
})

function edition(n) {
  const prefix = '../../../forms/sim-'+n+'/'
  const result = JSON.parse(read(prefix+'edition.json'))
  assert.equal(inputs['sim'+n],result.manifest_sha256)
  const data = name => read(name+'results.tsv').trimEnd().split('\n')
  const [header,...base] = data('../../../forms/reproduction/')
  const [same,...changed] = data(prefix)
  assert.equal(header,same)
  assert.equal(changed.length,result.altered)
  const rows = new Map([...base,...changed].map(r=>[r.split('\t')[0],r]))
  assert.equal(rows.size,result.matched)
  assert.equal(sha([header,...[...rows.values()].sort()],'\n'),result.results_sha256)
  return new Map([...rows].map(([k,v])=>[k,v.split('\t')[2]]))
}

test('all changed model levels are accounted for, including the unused URA0104 level',()=>{
  const old = mapPins(history('inputs'))
  for (const key of ['reader','sim31','terrain','save','descriptor','script']) assert.equal(inputs[key],old[key])
  assert.equal(inputs.sim32,'fba9e657ec7fce9dea6090e2c0d5abfc583d66950f7cc65c2dc1132f5e619c8e')
  assert.equal(inputs.runner,'8bb26fd80e611dba3a1baa449e06af4070bb9b0efc847146dde27cae485e98ff')
  const before = edition(31), after = edition(32)
  assert.deepEqual([...before.keys()].sort(),[...after.keys()].sort())
  const changed = [...before.keys()].filter(p=>before.get(p)!==after.get(p)).sort()
  const models = ordinary('models'), access = table('../T06/access')
  assert.equal(models.length,7)
  const paths = models.map(r=>('/units/'+r.model+'/'+r.model+'_lod'+r.level+'.scm').toLowerCase())
  assert.deepEqual(paths,changed)
  for (const [i,p] of paths.entries()) {
    const row = models[i], inventory = one(access.filter(r=>r.vpath===p))
    assert.deepEqual([row.sim31_sha256,row.sim32_sha256],[before.get(p),after.get(p)])
    assert.equal(inventory.seen_on,'*')
    assert.equal(row.stats,'1,1,1,1')
    assert.equal(row.reads,waves.map(w=>Number(inventory.data_on.split(',').includes(w))).join(','))
    assert.equal(row.reads==='0,0,0,0',row.level==='1'&&row.model==='URA0104')
  }
  const carrier = one(models.filter(r=>r.model==='UAA0310'))
  const isolated = table('../T82/models')
  for (const [name,field] of [['S31','sim31_sha256'],['K07','sim32_sha256']])
    assert.equal(carrier[field],one(isolated.filter(r=>r.label===name)).sha256)
  const oldOps = history('operations'), recorded = table('../T06/runs')
  assert.deepEqual(operations.map(r=>r.wave),waves)
  for (const [i,r] of operations.entries()) {
    const wanted = models.filter(m=>m.reads.split(',')[i]==='1').map(m=>m.model+'_L'+m.level).join(',')
    assert.equal(r.selected_models,wanted)
    const prior = one(select(oldOps,r.wave))
    assert.deepEqual(r,{...prior,selected_models:wanted})
    assert.equal(r.recording_sha256,one(recorded.filter(a=>a.test===r.wave)).replay_sha256)
    assert.equal(+r.packages,7)
    assert.equal(+r.map + +r.read + +r.open,+r.package_ops + +r.local_ops + +r.residual_ops + +r.auxiliary_ops)
  }
})

test('all eight ordinary readers match their repeat across every live and complete file',()=>{
  const prior = history('readers'), reference = origin('streams')
  assert.equal(readers.length,16)
  assert.deepEqual(ordinary('streams').map(r=>r.profile),['F2'])
  assert.equal(metadata.length,10)
  assert.equal(new Set(metadata.map(r=>r.name_sha256)).size,5)
  assert.equal(new Set(metadata.filter(r=>r.package==='projectiles').map(r=>r.name_sha256)).size,3)
  for (const [i,wave] of waves.entries()) {
    const runs = select(readers,wave), op = operations[i]
    const [R,N,F] = codes(i)
    assert.deepEqual(runs.map(r=>[r.series,r.role,r.comparison,r.profile]),[
      ['01','R','control',R],['71','N','control',N],['81','F','first',F],['82','F','repeat',F]])
    const archived = one(select(reference,wave).filter(r=>r.provider==='R'&&r.series==='1'))
    assert.deepEqual(files.map(k=>profile(R)[k]),files.map(k=>archived[k]))
    assert.equal(runs[0].receipt_sha256,archived.receipt_sha256)
    const base = one(select(prior,wave).filter(r=>r.series==='01'))
    for (const run of runs) {
      const report = profile(run.profile)
      const older = one(select(prior,wave).filter(r=>r.series===(run.role==='R'?'01':'71')))
      assert.equal(run.receipt_sha256,older.receipt_sha256)
      const current = run.role==='F'
      if (current) assert.deepEqual(pick(run,'boundary changed_files live_equal'),['same','-','1'])
      else for (const key of Object.keys(older).filter(k=>k!=='comparison')) assert.equal(run[key],older[key])
      assert.deepEqual(numbers(report,'states views entries live_entries'),numbers(profile(R),'states views entries live_entries'))
      assert.equal(report.registry_sha256,archived.registry_sha256)
      const status = Number(op.reports==='0,50'&&report.check50!==profile(R).check50)
      assert.deepEqual(numbers(run,'exit mismatches warnings checksum_warnings tracebacks errors spawns'),
        [status,status,8+status,status,1,0,[108,106,117,94][i]])
      assert.deepEqual([run.ended,run.crash],['False','False'])
      assert.deepEqual(numbers(run,'original_ops generated_ops'),run.role==='R'?[+op.residual_ops,0]:[0,+op.residual_ops])
      const signed = select(metadata,wave).filter(m=>m.series===run.series)
      assert(signed.every(r=>Math.abs(+r.stat_delta)===1))
      const sum = rows => rows.reduce((n,r)=>n + +r.stat_delta,0)
      for (const group of ['effects','env','meshes','projectiles'])
        assert.equal(+run[group+'_delta'],sum(signed.filter(m=>m.package===group)))
      assert.equal(+run.stats,+base.stats+sum(signed))
    }
    const diff = (a,b) => files.filter(k=>profile(a)[k]!==profile(b)[k])
    assert.deepEqual(diff(N,F),i===1?files.slice(0,4):[])
    assert.deepEqual(diff(R,F),i===3?[]:files.slice(0,4))
  }
})

test('state hashes, view intervals and checks distinguish computed values from stored reports',()=>{
  const previous = history('states'), samples = table('../T06/samples')
  assert.deepEqual(states.map(r=>+r.beat),seq(0,72))
  assert.equal(coverage.length,8)
  for (const [i,wave] of waves.entries()) {
    const last = i===2?63:72
    const original = samples.filter(r=>r.test===wave)
    const values = role=>previous.map((r,j)=>r[stream(i,role).profile]??states[j].F2)
    assert.deepEqual(values('R').slice(0,61),original.map(r=>r.state))
    assert.equal(operations[i].reports,i===2?'0':'0,50')
    for (const role of 'RNF') {
      const f = stream(i,role), file = values(role)
      file.forEach((v,k)=>assert.match(v,k<=last?/^[0-9a-f]{16}$/:/^-$/))
      const rows = file.slice(0,last+1).map((s,k)=>k+' '+s)
      assert.equal(sha(rows),f.states_sha256)
      assert.equal(sha(rows.slice(0,61)),f.live_states_sha256)
      assert.deepEqual([f.state5,f.state60],[file[5],file[60]])
      assert.equal(f.check0,original[0].native)
      assert.equal(f.check50===original[50].native,role==='R'||i===3)
      assert.equal(sha(['0 '+f.check0,'50 '+f.check50]),f.checks_sha256)
    }
    assert.equal(stream(i,'N').check50===stream(i,'F').check50,i!==1)
    const intervals = select(coverage,wave)
    assert.deepEqual(intervals.map(r=>r.interval),['live','later'])
    for (const [j,r] of intervals.entries()) {
      const [first,hi,view] = j?[61,last,last+1]:[0,60,60]
      assert.deepEqual(numbers(r,'first last_state last_view'),[first,hi,view])
      for (const pair of ['N_R','F_R','F_N']) {
        const [a,b] = pair.split('_').map(values)
        const stop = {N_R:[73,73,62,0],F_R:[73,71,62,0],F_N:[0,73,0,0]}[pair][i]
        const changed = seq(first,hi).filter(k=>a[k]!==b[k])
        assert.deepEqual(expand(r[pair+'_states'],first,hi),changed)
        assert.deepEqual(changed,seq(first,hi).filter(k=>k>=5&&k<=stop))
        assert.deepEqual(expand(r[pair+'_views'],first,view),seq(first,view).filter(k=>k>=5&&k<=stop))
      }
    }
  }
})

test('only the identified carrier weapon and aircraft change, across all matching ordered keys',()=>{
  const before = history('keys').filter(k=>k.N_R!=='-'||k.N_R_later!=='-')
  const id = k=>[k.wave,k.lane,k.id_hex].join('/')
  assert.equal(keys.length,29)
  assert.deepEqual(keys.map(id).sort(),before.map(id).sort())
  const repaired = keys.filter(k=>k.F_N!=='-'||k.F_N_later!=='-')
  assert.deepEqual(repaired.map(id),['final2/e/50000004','final2/e/0000007d'])
  assert.deepEqual(repaired.map(k=>[k.F_N,k.F_N_later]),[['5-60','61-71'],['42-60','61-73']])
  assert.equal(keys.filter(k=>k.F_R!=='-').length,27)
  assert.equal(new Set(keys.filter(k=>k.F_R!=='-').map(k=>k.wave+'/'+k.id_hex)).size,24)
  for (const k of keys) {
    const t = one(before.filter(b=>id(b)===id(k)))
    for (const suffix of ['','_later']) {
      assert.equal(k['N_R'+suffix],t['N_R'+suffix])
      assert.equal(k['F_R'+suffix],repaired.includes(k)?'-':t['N_R'+suffix])
      assert.equal(k['F_N'+suffix],repaired.includes(k)?t['N_R'+suffix]:'-')
    }
    const priorExtra = k.wave==='final1'&&['0000005d','0000005e','00000061','00000062'].includes(k.id_hex)
    for (const role of 'RN') assert.equal(k[role+'_sha256']===t[role+'_sha256'],!priorExtra)
    assert.notEqual(k.R_sha256,k.N_sha256)
    assert.equal(k.F_sha256,repaired.includes(k)?k.R_sha256:k.N_sha256)
  }
  const objects = select(origin('objects'),'final2')
  const samples = id=>objects.filter(r=>r.id===BigInt('0x'+id).toString())
  for (const [hex,unit] of [['50000004','uaa0310'],['50000007','ual0401']]) {
    const beam = samples(hex)
    assert.deepEqual(beam.map(r=>+r.tick),[5,50])
    for (const r of beam) assert.deepEqual([r.launcher_registered,r.parent_registered,r.enabled],[unit,unit,'false'])
  }
  const aircraft = samples('0000007d')
  assert.deepEqual(aircraft.map(r=>+r.tick),[43,50])
  for (const r of aircraft) assert.deepEqual([r.unit,r.parent_registered],['uaa0303','uaa0310'])
})

test('recount every disposition on beats 0 through 60 and the later rows independently',()=>{
  const older = history('coverage')
  const totals = {live:[0,0,0,0,0,0],later:[0,0,0,0,0,0]}
  for (const r of coverage) {
    const base = one(select(older,r.wave).filter(t=>t.interval===r.interval))
    assert.equal(r.entries,base.entries)
    const suffix = r.interval==='live'?'':'_later'
    const tally = [+r.entries,0,0,0,0,0]
    for (const k of select(keys,r.wave)) {
      const sets = ['N_R','F_R','F_N'].map(pair=>new Set(expand(k[pair+suffix],+r.first,+r.last_view)))
      for (const beat of new Set(sets.flatMap(s=>[...s]))) {
        const [before,now,between] = sets.map(s=>s.has(beat))
        assert(Number(before)+Number(now)+Number(between)>=2)
        tally[!before?3:!now?2:between?5:4]++
      }
    }
    tally[1] = tally[0]-tally.slice(2).reduce((a,b)=>a+b)
    assert.deepEqual(tally,numbers(r,'entries equal restored lost unchanged_wrong third'))
    assert.equal(tally[2]+tally[4]+tally[5],+base.lost + +base.unchanged_wrong + +base.third)
    assert.equal(tally[4],(suffix?[231,11,2,0]:[971,56,103,0])[waves.indexOf(r.wave)])
    tally.forEach((n,i)=>totals[r.interval][i]+=n)
  }
  assert.deepEqual(totals.live,[60092,58887,75,0,1130,0])
  assert.deepEqual(totals.later,[12125,11857,24,0,244,0])
})
