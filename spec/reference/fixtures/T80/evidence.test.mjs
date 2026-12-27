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

function table(name) {
  const [header,...lines] = readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replace(/\r?\n$/,'').split(/\r?\n/)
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
const prior = name => table('../T76/identity-'+name)
const inputs = Object.fromEntries(table('inputs').map(r=>[r.item,r.sha256]))
const readers = table('readers')
const operations = table('operations')
const profiles = table('streams')
const coverage = table('coverage')
const keys = table('keys')
const states = table('states')
const profile = p => one(profiles.filter(r=>r.profile===p))
const files = ['states','checks','views','entries','registry'].map(k=>k+'_sha256')
const digests = row => files.map(key=>row[key])
const code = (wave,role) => role==='N'&&wave==='final4'?'R4':role+wave.at(-1)

test('native input identities and actual model reads agree with T06 and the earlier reader',()=>{
  const old = Object.fromEntries(prior('inputs').map(r=>[r.name,r.sha256]))
  assert.deepEqual(Object.keys(inputs),['reader','sim30','sim31','terrain','save','descriptor','script',
    'UEA0001','XSB2301','URB0304','UEB0304','XRB2308','URB4201'])
  assert.equal(table('inputs').length,13)
  assert.equal(new Set(Object.values(inputs)).size,13)
  for (const k of ['reader','terrain','save','descriptor','script']) assert.equal(inputs[k],old[k])
  assert.equal(inputs.sim30,old.manifest)
  assert.equal(inputs.sim31,'dbc98c041dc17fca719889d3259f04a617d1b89624782fc21edf2c8a38e2b394')
  assert.equal(inputs.UEA0001,old.uea0001)
  assert.notEqual(inputs.XSB2301,old.xsb2301)
  const access = table('../T06/access'), actors = table('../T06/actors')
  const models = ['UEA0001,UEB0304','UEA0001','UEA0001,URB0304,XRB2308,URB4201','UEA0001,XSB2301']
  assert.deepEqual(operations.map(r=>r.wave),waves)
  for (const [i,r] of operations.entries()) {
    const wave = r.wave
    const old = one(prior('names').filter(v=>v.wave===wave))
    assert.equal(r.recording_sha256,old.replay_sha256)
    assert.equal(r.reports,wave==='final3'?'0':'0,50')
    const spawned = actors.filter(a=>a.test===wave&&a.seq!=='0').map(a=>a.unit)
    assert.equal(sha(spawned),r.spawns_sha256)
    const names = access.filter(a=>a.provider.endsWith('.scd')&&(a.data_on==='*'||a.data_on.split(',').includes(wave)))
    assert.equal(sha(names.map(a=>a.vpath).sort(),'\n'),r.names_sha256)
    assert.equal(r.names_sha256,old.names_sha256)
    const loaded = Object.keys(inputs).slice(7).filter(key=>{
      const u = key.toLowerCase()
      return names.some(a=>a.vpath==='/units/'+u+'/'+u+'_lod0.scm'&&a.operations.split(',').includes('read'))
    })
    assert.equal(loaded.join(','),models[i])
    assert.equal(r.selected_models,models[i])
    assert.deepEqual(numbers(r,'packages package_ops local_ops residual_ops residual_names auxiliary_ops'),
      [7,[9700,9654,9741,9681][i],5,names.length+1,names.length,5])
    assert.deepEqual(numbers(r,'map read open list listed'),[[9674,9630,9697,9668][i],[136,136,163,109][i],2,19,4786])
    assert.equal(+r.map + +r.read + +r.open,+r.package_ops + +r.local_ops + +r.residual_ops + +r.auxiliary_ops)
    const archived = prior('runs').filter(v=>v.wave===wave)
    assert.equal(archived.length,4)
    for (const a of archived) assert.deepEqual([+a.package_ops,+a.residual_ops,+a.spawns],
      [+r.package_ops + +r.local_ops,+r.residual_ops,spawned.length])
  }
})

test('all nine sim-31 readers retain the native status and the incomplete repeat has its own boundary',()=>{
  assert.equal(readers.length,17)
  assert.equal(profiles.length,12)
  const variance = {
    final1:{71:[0,0,1],72:[1,0,0],73:[1,0,0]},final2:{'02':[0,1,0],72:[0,0,-1]},
    final3:{72:[0,0,-1]},final4:{71:[1,0,1],72:[1,0,0]}
  }
  const historical = prior('streams')
  const common = profile('R1').registry_sha256
  for (const [i,wave] of waves.entries()) {
    const runs = readers.filter(r=>r.wave===wave)
    assert.deepEqual(runs.map(r=>r.series),i===0?['01','02','71','72','73']:['01','02','71','72'])
    for (const r of runs) {
      const role = r.series==='01'?'R':r.series==='02'?'S':'N'
      const short = wave==='final1'&&r.series==='72'
      const status = {71:'first',72:short?'short':'repeat',73:'retry'}[r.series]??'control'
      assert.deepEqual([r.role,r.comparison,r.profile],[role,status,short?'N1x':code(wave,role)])
      const archive = one(historical.filter(a=>a.wave===wave&&a.series===(role==='S'?'2':'1')&&a.provider===(role==='N'?'C':role)))
      assert.equal(r.receipt_sha256,archive.receipt_sha256)
      const f = profile(r.profile)
      if (role!=='N'||[1,3].includes(i)) assert.deepEqual(digests(f),digests(archive))
      const expected = Number(operations[i].reports==='0,50'&&f.check50!==profile('R'+(i+1)).check50)
      assert.deepEqual(numbers(r,'exit mismatches warnings checksum_warnings tracebacks errors spawns'),
        [expected,expected,8+expected,expected,1,0,[108,106,117,94][i]])
      assert.deepEqual([r.ended,r.crash],['False','False'])
      const count = +operations[i].residual_ops
      assert.deepEqual(numbers(r,'original_ops generated_ops'),role==='R'?[count,0]:[0,count])
      const delta = numbers(r,'effects_delta env_delta meshes_delta')
      assert.deepEqual(delta,variance[wave][r.series]??[0,0,0])
      assert.equal(+r.stats,[9451,9406,9505,9417][i]+delta.reduce((a,b)=>a+b))
      assert.equal(f.registry_sha256,common)
      assert.deepEqual(numbers(f,'states views entries live_entries'),
        [[73,73,64,73][i],[74,74,65,74][i]-Number(short),[19468,18866,18380,15503][i]-286*Number(short),
          [15530,15036,17102,12424][i]])
    }
  }
  for (const k of [...files,'live_states_sha256','live_views_sha256','live_entries_sha256'])
    assert.equal(profile('N1x')[k]===profile('N1')[k],!['views_sha256','entries_sha256'].includes(k))
  assert.equal(readers.filter(r=>r.role==='N'&&r.exit==='1').length,5)
})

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

test('all native states and computed check files reproduce their hashes and differing intervals',()=>{
  assert.deepEqual(states.map(r=>+r.beat),seq(0,72))
  const priorStates = table('../T06/samples')
  for (const [i,wave] of waves.entries()) {
    const live = priorStates.filter(r=>r.test===wave)
    assert.equal(live.length,61)
    const last = i===2?63:72
    const values = role=>states.map(r=>r[role+(i+1)])
    assert.deepEqual(values('R').slice(0,61),live.map(r=>r.state))
    for (const role of ['R','S','N']) {
      const f = profile(code(wave,role)), seq = values(role)
      seq.forEach((v,k)=>assert.match(v,k<=last?/^[0-9a-f]{16}$/:/^-$/))
      const rows = seq.slice(0,last+1).map((s,k)=>k+' '+s)
      assert.equal(sha(rows),f.states_sha256)
      assert.equal(sha(rows.slice(0,61)),f.live_states_sha256)
      assert.deepEqual([f.state5,f.state60],[seq[5],seq[60]])
      assert.equal(f.check0,live[0].native)
      assert.equal(f.check50===live[50].native,role==='R'||(role==='N'&&i===3))
      assert.equal(sha(['0 '+f.check0,'50 '+f.check50]),f.checks_sha256)
      if (role!=='N') {
        const t76 = one(prior('endpoints').filter(r=>r.wave===wave&&r.provider===role))
        for (const key of ['state5','state60','check0','check50']) assert.equal(f[key],t76[key])
      }
    }
    const records = coverage.filter(r=>r.wave===wave)
    assert.deepEqual(records.map(r=>r.interval),['live','later'])
    for (const [j,r] of records.entries()) {
      const [first,hi,view] = j?[61,last,last+1]:[0,60,60]
      assert.deepEqual(numbers(r,'first last_state last_view'),[first,hi,view])
      for (const pair of ['S_R','N_R','N_S']) {
        const [a,b] = pair.split('_').map(values)
        const changed = seq(first,hi).filter(k=>a[k]!==b[k])
        const stop = pair==='N_R'?[73,73,62,0][i]:last+1
        assert.deepEqual(expand(r[pair+'_states'],first,hi),changed)
        assert.deepEqual(changed,seq(first,hi).filter(k=>k>=5&&k<=stop))
        assert.deepEqual(expand(r[pair+'_views'],first,view),seq(first,view).filter(k=>k>=5&&k<=stop))
      }
    }
  }
})

const extraRestorations = {
  final1:['5ff00002'],final2:[],
  final3:['00000061','50000008','5ff00003',...seq(1,19).filter(n=>n!==15).map(n=>(0x10000000+n).toString(16))],
  final4:[]
}

test('all changed keys follow the T76 intervals except the measured stationary and projectile restorations',()=>{
  const old = prior('keys')
  const id = k=>[k.wave,k.lane,k.id_hex].join('/')
  assert.equal(keys.length,62)
  assert.deepEqual(keys.map(id).sort(),old.map(id).sort())
  for (const k of keys) {
    const t = one(old.filter(o=>id(o)===id(k)))
    const corrected = k.lane==='e'&&extraRestorations[k.wave].includes(k.id_hex)
    for (const suffix of ['','_later']) {
      assert.equal(k['S_R'+suffix],t['S_R'+suffix])
      assert.equal(k['N_R'+suffix],corrected?'-':t['C_R'+suffix])
      assert.equal(k['N_S'+suffix],corrected?t['S_R'+suffix]:t['C_S'+suffix])
    }
    for (const pair of ['S_R','N_R','N_S']) {
      const [a,b] = pair.split('_')
      assert.equal(k[a+'_sha256']===k[b+'_sha256'],k[pair]==='-'&&k[pair+'_later']==='-')
    }
  }
  const unresolved = keys.filter(k=>k.N_R!=='-')
  assert.equal(unresolved.length,29)
  assert.equal(new Set(unresolved.map(k=>k.wave+'/'+k.id_hex)).size,26)
  assert.deepEqual(unresolved.filter(k=>k.wave==='final3').map(k=>[k.id_hex,k.N_R,k.N_R_later]),
    [['5000000e','5-60','61-62'],['50000000','12-58','-']])
})

test('T76 links the extra restorations to the sampled objects and identifies both remaining final3 launchers',()=>{
  const objects = prior('objects')
  const link = (wave,key)=>objects.filter(r=>r.wave===wave&&r.id===BigInt('0x'+key).toString())
  for (const [wave,affected] of Object.entries(extraRestorations)) for (const key of affected) {
    const samples = link(wave,key)
    assert.equal(samples.length,2)
    for (const obj of samples) {
      if (wave==='final1') assert.equal(obj.parent_registered,'ueb0304')
      else if (key==='00000061') assert.equal(obj.unit,'xrb2309')
      else if (key.startsWith('1')) assert.equal(obj.launcher_registered,'urb0304')
      else assert.equal(obj.parent_registered,'urb4201')
    }
  }
  for (const [key,unit] of [['50000000','url0001'],['5000000e','url0402']])
    assert.deepEqual(link('final3',key).map(r=>r.launcher_registered),[unit,unit])
})

test('no matching row is lost and all third values are on the six prior final1 objects',()=>{
  assert.equal(coverage.length,8)
  const old = prior('coverage')
  const totals = {live:[0,0,0,0,0,0],later:[0,0,0,0,0,0]}
  for (const r of coverage) {
    const base = one(old.filter(t=>t.wave===r.wave&&t.interval===r.interval))
    assert.equal(r.entries,base.entries)
    const suffix = r.interval==='live'?'':'_later'
    const tally = [+r.entries,0,0,0,0,0]
    for (const k of keys.filter(k=>k.wave===r.wave)) {
      const sets = ['S_R','N_R','N_S'].map(pair=>new Set(expand(k[pair+suffix],+r.first,+r.last_view)))
      for (const b of new Set(sets.flatMap(s=>[...s]))) {
        const [before,now,between] = sets.map(s=>s.has(b))
        assert(Number(before)+Number(now)+Number(between)>=2)
        const bin = !before?3:!now?2:between?5:4
        tally[bin]++
        if (bin===5) {
          assert.equal(k.wave,'final1')
          const id = Number.parseInt(k.id_hex,16)
          assert([93,94,97,98,116,117].includes(id))
          assert(b>=(id===116?48:6))
        }
      }
    }
    tally[1] = tally[0]-tally.slice(2).reduce((a,b)=>a+b)
    assert.equal(tally[2]+tally[4]+tally[5],+base.S_differences)
    assert.equal(tally[3],0)
    assert.deepEqual(tally,numbers(r,'entries equal restored lost unchanged_wrong third'))
    assert.equal(tally[4]+tally[5],(suffix?[231,35,2,0]:[971,131,103,0])[waves.indexOf(r.wave)])
    tally.forEach((n,i)=>totals[r.interval][i]+=n)
  }
  assert.deepEqual(totals.live,[60092,57303,1584,0,917,288])
  assert.deepEqual(totals.later,[12125,11643,214,0,190,78])
})
