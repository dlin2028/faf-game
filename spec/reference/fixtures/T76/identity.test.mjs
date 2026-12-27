import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const waves = ['final1','final2','final3','final4']
const five = ['states','checks','views','entries','registry'].map(s=>s+'_sha256')
const sha = (rows,eol='\n') => createHash('sha256').update(rows.join(eol)+eol).digest('hex')
const one = rows => {
  assert.equal(rows.length,1)
  return rows[0]
}

function table(name) {
  const local = !name.startsWith('../')
  const url = new URL((local?'identity-':'')+name+'.tsv',import.meta.url)
  const [header,...rows] = readFileSync(url,'utf8').replace(/\r?\n$/,'').split(/\r?\n/)
  const columns = header.split('\t')
  assert.equal(new Set(columns).size,columns.length)
  return rows.map(row=>{
    const values = row.split('\t')
    assert.equal(values.length,columns.length,name)
    return Object.fromEntries(columns.map((key,i)=>{
      const value = values[i]
      if (local) assert.match(value,/^[a-zA-Z0-9,_-]+$/)
      if (key.endsWith('sha256') && !(key==='observations_sha256' && value==='-'))
        assert.match(value,/^[a-f0-9]{64}$/)
      return [key,value]
    }))
  })
}

const names = table('names')
const runs = table('runs')
const streams = table('streams')
const objects = table('objects')
const keys = table('keys')
const coverage = table('coverage')
const endpoints = table('endpoints')
const actors = table('../T06/actors')
const records = table('../T06/runs')
const select = (table,wave) => table.filter(row=>row.wave===wave)
const identity = row => Object.values(row).join('\t')
const sessions = rows => rows.map(r=>r.series+r.provider)
const digests = row => five.map(key=>row[key])

test('the three inputs use the same reader and field with the two measured C12 identities',()=>{
  const inputs = table('inputs')
  const old = Object.fromEntries(table('../T74/inputs').map(r=>[r.item,r.sha256]))
  const expected = {
    reader:old.reader, manifest:old.manifest,
    uea0001:'a03b3454c7081e8704ea1f6e9831795c4fbb4e4c7d0e32c8e7faf06ce8efee69',
    xsb2301:'92db4197ae29220a81b040a080187cf6f3f886a05fc66fb13e31195a0085228c',
    terrain:old.terrain, save:old.save, descriptor:old.descriptor, script:old.plain_script
  }
  assert.deepEqual(inputs,Object.entries(expected).map(([name,sha256])=>({name,sha256})))
  assert.deepEqual(names.map(r=>r.wave),waves)
  for (const rows of [runs,streams,objects,keys,coverage,endpoints])
    assert(rows.every(r=>waves.includes(r.wave)))
})

test('the residual name sets agree with T06 and final3 lacks the second stored report',()=>{
  const access = table('../T06/access')
  const reports = table('../T59/a29-coverage')
  const prior = []
  for (const [i,w] of waves.entries()) {
    const record = one(records.filter(r=>r.test===w))
    const report = one(reports.filter(r=>r.test===w))
    assert.deepEqual([report.reports,report.first_missing],w==='final3'?['1','50']:['2','-'])
    assert.deepEqual([record.last_beat,record.live_checks,record.reader_checks],['60','2','2'])
    const paths = access.filter(r=>r.provider.endsWith('.scd') &&
      (r.data_on==='*'||r.data_on.split(',').includes(w))).map(r=>r.vpath).sort()
    assert.equal(paths.length,[101,103,110,87][i])
    assert.equal(new Set(paths).size,paths.length)
    for (const old of prior) assert.equal(paths.filter(p=>old.includes(p)).length,5)
    prior.push(paths)
    const models = ['uea0001','xsb2301'].filter(id=>paths.includes('/units/'+id+'/'+id+'_lod0.scm'))
    assert.deepEqual(models,w==='final4'?['uea0001','xsb2301']:['uea0001'])
    assert.deepEqual(names[i],{wave:w,names_sha256:sha(paths),C12_reads:String(models.length),replay_sha256:record.replay_sha256})
    const ordinary = select(runs,w)
    assert.deepEqual(sessions(ordinary),['1R','1C','2R','2S'])
    for (const r of ordinary) {
      const failed = r.provider==='S'||(r.provider==='C'&&w!=='final4')
      const reportsMismatch = Number(failed && report.reports==='2')
      assert.deepEqual([r.ended,r.crash,+r.exit,+r.mismatches,+r.warnings],['False','False',reportsMismatch,reportsMismatch,8+reportsMismatch])
      assert.equal(+r.spawns,actors.filter(a=>a.test===w && a.seq!=='0').length)
      assert.deepEqual([+r.package_ops,+r.residual_ops,+r.residual_names],[[9705,9659,9746,9686][i],paths.length+1,paths.length])
      assert.equal(r.C12_models,r.provider==='C'?models.join(','):'-')
    }
  }
  assert.equal(prior[0].filter(p=>prior.every(paths=>paths.includes(p))).length,5)
})

test('the clean references repeat, observers preserve all files and only C on final4 equals R',()=>{
  const registry = table('../T02/registry')
  assert.equal(registry.length,5334)
  const reg = sha(registry.map(r=>r.ordinal+' '+r.identifier),'\r\n')
  const t74 = table('../T74/streams').filter(r=>r.series==='1')
  const samples = table('../T06/samples')
  for (const w of waves) {
    const passes = select(streams,w)
    const last = +one(records.filter(r=>r.test===w)).reader_beats
    const points = select(endpoints,w)
    const ref = beat => one(samples.filter(r=>r.test===w&&+r.beat===beat))
    const [r,c,again,s] = passes
    const positive = w==='final4'
    assert.deepEqual(sessions(passes),positive?['1R','1C','2R','2S']:['1R','1C','2R','2S','3R','3C'])
    assert.deepEqual(points.map(row=>row.provider),['R','S','C'])
    assert.deepEqual(digests(r),digests(again))
    assert.equal(r.receipt_sha256,again.receipt_sha256)
    assert.equal(c.receipt_sha256===s.receipt_sha256,!positive)
    for (const key of five.slice(0,4)) {
      assert.notEqual(r[key],s[key])
      assert.notEqual(c[key],s[key])
      assert.equal(c[key]===r[key],positive)
    }
    if (positive) {
      for (const [row,arm] of [[r,'R'],[s,'F']])
        assert.deepEqual(digests(row),digests(one(t74.filter(t=>t.arm===arm))))
    }
    for (const row of passes) {
      assert.equal(row.registry_sha256,reg)
      const ep = one(points.filter(p=>p.provider===row.provider))
      const match = row.provider==='R'||(row.provider==='C'&&positive)
      assert.equal(ep.check0,ref(0).native)
      for (const [key,value] of [['state5',ref(5).state],['state60',ref(60).state],['check50',ref(50).native]]) {
        assert.match(ep[key],key==='check50'?/^[a-f0-9]{32}$/:/^[a-f0-9]{16}$/)
        assert.equal(ep[key]===value,match)
      }
      assert.equal(sha(['0 '+ep.check0,'50 '+ep.check50],'\r\n'),row.checks_sha256)
      assert.deepEqual([ep.states,ep.later_states,ep.views,ep.later_views],
        match?['-','-','-','-']:['5-60','61-'+(last-1),'5-60','61-'+last])
      if (row.series==='3') {
        const base = row.provider==='C'?c:r
        assert.deepEqual(digests(row),digests(base))
        assert.notEqual(row.receipt_sha256,base.receipt_sha256)
        assert.equal(row.observations_sha256,sha(select(objects,w).map(identity)))
      } else assert.equal(row.observations_sha256,'-')
    }
  }
})

// Expand maximal closed intervals. Two or three pairwise differences are possible.
function beats(text,lo,hi) {
  if (text==='-') return []
  const result = []
  for (const interval of text.split(',')) {
    assert.match(interval,/^[1-9]\d*(?:-[1-9]\d*)?$/)
    const [start,end=start] = interval.split('-').map(Number)
    assert(start>=lo && end<=hi && start<=end)
    assert.equal(interval,start===end?String(start):start+'-'+end)
    if (result.length) assert(start>result.at(-1)+1)
    for (let b=start;b<=end;b++) result.push(b)
  }
  return result
}

test('every recorded key reconciles the three comparisons and both windows',()=>{
  const totals = [
    [[15530,1031,1027,4,0,288,11],[3938,242,242,0,0,78,0]],
    [[15036,467,131,336,0,0,0],[3830,113,35,78,0,0,0]],
    [[17102,1123,1011,112,0,0,0],[1278,90,82,8,0,0,0]],
    [[12424,168,0,168,0,0,0],[3079,37,0,37,0,0,0]]
  ]
  assert.equal(keys.length,62)
  assert.equal(new Set(keys.map(k=>[k.wave,k.lane,k.id_hex].join('/'))).size,keys.length)
  for (const [i,w] of waves.entries()) {
    const intervals = select(coverage,w)
    const last = +one(records.filter(r=>r.test===w)).reader_beats
    assert.deepEqual(intervals.map(r=>r.interval),['live','later'])
    for (const [j,row] of intervals.entries()) {
      const suffix = j?'_later':''
      const [lo,hi] = j?[61,last]:[0,60]
      assert.deepEqual([+row.first,+row.last_state,+row.last_view],[lo,j?hi-1:hi,hi])
      const sum = [+row.entries,0,0,0,0,0,0]
      for (const k of select(keys,w)) {
        assert.match(k.id_hex,/^[a-f0-9]{8}$/)
        assert.match(k.lane,/^[en]$/)
        assert.match(k.birth,/^(?:0|[1-9]\d*)$/)
        const sets = ['S_R','C_R','C_S'].map(pair=>new Set(beats(k[pair+suffix],Math.max(lo,+k.birth),hi)))
        if (!j) assert(sets.some(s=>s.size>0))
        for (const b of new Set(sets.flatMap(s=>[...s]))) {
          const [s,c,between] = sets.map(set=>set.has(b))
          assert(+s + +c + +between>=2)
          if (s) sum[1]++
          if (c) sum[2]++
          if (between) sum[!c?3:!s?4:5]++
          if (c&&k.lane==='n') sum[6]++
        }
      }
      assert.deepEqual(sum,totals[i][j])
      assert.deepEqual(sum,[+row.entries,+row.S_differences,+row.C_differences,+row.restored,
        +row.lost,+row.changed_again,+row.C_unit_updates])
    }
  }
})

const decimal = key => BigInt('0x'+key.id_hex).toString()
const live = w => select(keys,w).filter(k=>k.C_R!=='-')

test('the altered values that still disagree with R occur on six final1 objects',()=>{
  const altered = live('final1').filter(k=>k.C_S!=='-')
  assert.deepEqual(altered.map(k=>[decimal(k),k.S_R,k.C_R,k.C_S]),[
    ...['93','94','97','98'].map(id=>[id,'5-60','6-60','5-60']),
    ['116','6-60','6-60','48-60'],['117','6-60','6-60','6-60']
  ])
  const changed = (wave,lane,id) => one(live(wave).filter(k=>k.lane===lane&&decimal(k)===id))
  assert.equal(changed('final1','n','113').C_R,'38,48-49')
  assert.equal(changed('final1','e','70').C_R,'38-39,48-49')
  assert.equal(changed('final1','e','118').C_R,'39-60')
  assert.equal(changed('final1','e','1342177297').C_R,'39-60')
  assert.equal(changed('final2','e','125').C_R,'42-60')
  const delayed = changed('final3','e','1342177280')
  assert.deepEqual([delayed.birth,delayed.C_R,delayed.C_R_later],['0','12-58','-'])
})

test('the 51 live keys schedule two exact lookups of each of 48 distinct objects',()=>{
  for (const [i,w] of waves.entries()) {
    const first = new Map()
    const rows = select(objects,w)
    for (const k of live(w)) {
      const beat = beats(k.C_R,5,60)[0]
      first.set(decimal(k),Math.min(first.get(decimal(k))??beat,beat))
    }
    assert.deepEqual([live(w).length,first.size],[[25,22],[3,3],[23,23],[0,0]][i])
    const ordered = [...first].sort((a,b)=>a[1]-b[1])
    const expected = ordered.map(([id,b])=>[b===5?5:b+1,id]).concat(ordered.map(([id])=>[50,id]))
    assert.deepEqual(rows.map(r=>[+r.tick,r.id]),expected)
    const names = new Map()
    const roster = new Set(actors.filter(a=>a.test===w).map(a=>a.unit))
    for (const r of rows) {
      for (const [id,unit,registered] of [[r.id,r.unit,r.registered],[r.parent,r.parent_unit,r.parent_registered],
        [r.launcher,r.launcher_unit,r.launcher_registered]]) {
        if (id==='-') assert.deepEqual([unit,registered],['-','-'])
        else {
          assert.match(id,/^(?:0|[1-9]\d*)$/)
          if (names.has(id)) assert.deepEqual(names.get(id),[unit,registered])
          names.set(id,[unit,registered])
          if (registered!=='-') {
            assert(roster.has(registered))
            assert.equal(registered,unit)
          }
        }
      }
      if (r.launcher!=='-'&&r.launcher_unit!=='urb0304') {
        assert.equal(r.enabled,'false')
        assert.equal(r.parent,r.launcher)
      } else assert.equal(r.enabled,'-')
    }
    const transitions = rows.filter(r=>r.tick==='50').flatMap(r=>{
      const before = one(rows.filter(p=>p.id===r.id&&p.tick!=='50'))
      assert.equal(before.launcher,r.launcher)
      return before.parent===r.parent?[]:[[r.id,before.parent,r.parent]]
    })
    assert.deepEqual(transitions,[
      [['114','114','104'],['115','115','104'],['116','116','108']],
      [],[['97','268435456','97']],[]
    ][i])
  }
})

test('the tick 50 relationships partition the 2169 live differences and preserve unusual links',()=>{
  const expected = [
    {xes0307:[5,224],xea0002:[5,100],uel0401:[5,185],ues0401:[5,166],ueb0304:[5,56],other:[6,296]},
    {uaa0310:[5,75],ual0401:[5,56]},
    {urb0304:[6,740],urb4201:[5,112],url0402:[5,56],xrb2309:[5,56],url0001:[12,47]}
  ]
  for (const [i,w] of waves.slice(0,3).entries()) {
    const at50 = select(objects,w).filter(r=>r.tick==='50')
    const byId = new Map(at50.map(r=>[r.id,r]))
    const result = {}
    for (const k of live(w)) {
      let r = byId.get(decimal(k))
      const seen = new Set()
      while (r.parent!==r.id && byId.has(r.parent)) {
        assert(!seen.has(r.id))
        seen.add(r.id)
        r = byId.get(r.parent)
      }
      const label = [r.launcher_unit,r.unit,r.parent_unit].find(u=>Object.hasOwn(expected[i],u))??'other'
      const changed = beats(k.C_R,5,60)
      const pair = result[label]??=[Infinity,0]
      pair[0] = Math.min(pair[0],changed[0])
      pair[1] += changed.length
    }
    assert.deepEqual(result,expected[i])
  }
  const selectId = (w,id) => select(objects,w).filter(r=>r.id===String(id))
  assert.deepEqual(selectId('final1',113).map(r=>r.parent),['113','113'])
  assert.deepEqual(selectId('final1',118).map(r=>[r.unit,r.registered,r.parent_registered]),
    Array(2).fill(['xea0002','-','xeb2402']))
  assert.deepEqual(selectId('final2',125).map(r=>[r.unit,r.parent_registered]),Array(2).fill(['uaa0303','uaa0310']))
  assert.deepEqual(selectId('final3',1342177280).map(r=>[r.parent,r.launcher,r.launcher_registered]),
    Array(2).fill(['0','0','url0001']))
  const projectiles = select(objects,'final3').filter(r=>r.launcher_registered==='urb0304'&&r.tick!=='50')
  assert.deepEqual(projectiles.map(r=>+r.tick-1),[6,10,11,16,17,23,28,32,36].flatMap(n=>[n,n]))
  for (const r of projectiles) {
    assert.equal(r.id,r.parent)
    assert.equal(r.launcher,'84')
    const key = one(live('final3').filter(k=>decimal(k)===r.id))
    assert.equal(key.C_R,key.birth+'-60')
    assert.equal(+key.birth,+r.tick-1)
  }
})
