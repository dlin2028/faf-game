import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {records} from '../../audit.mjs'

const sha = text => createHash('sha256').update(text).digest('hex')
const raw = name => readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
const table = name => records(raw(name),name)
const field = name => table('../'+name).filter(r=>(r.wave??r.test)==='final1')
const index = rows => Object.fromEntries(rows.map(r=>[r.profile,r]))
const pick = (r,keys) => keys.split(' ').map(k=>r[k])
const num = (r,keys) => pick(r,keys).map(Number)
const readers = table('readers'), coverage = table('coverage'), effects = table('effects')
const profiles = index(table('streams'))
const {R1,C1,N1,D,D74} = profiles
const arms = ['D','EF','DEF','E','F']
const sources = {R1:'R1',C1:'C1',N1:'N1',D74:'D',EF:'EF',DEF:'DEF',E:'E',F:'F',D:'D'}

test('screened measurements keep the reviewed rows and the three pre-trial clip identities',()=>{
  const pins = {
    clips:'5b903eefc58f8824219b576ba4838895e3354928d8561c823b47e194df9125d6',
    readers:'2ae06d1c4ae32a057d2ed8a4f983bac735fa20b18fba32ec0e5c2f11be32732c',
    streams:'36b2bf72662d61ab48d02da8608d5bd57a4b778b024b85169825f5a1518b3a82',
    effects:'e53aaed3deb5fc982f468a4bf154fef69446e67c238e315d9aa291633e18431c',
    coverage:'5336aeb601b9e729a41c8a859481e43c229fe9f573a9b5d12780feeba2520588'
  }
  for (const [name,pin] of Object.entries(pins)) assert.equal(sha(raw(name)),pin,name)
  const clips = table('clips')
  assert.equal(clips.map(c=>c.label).join(''),'DEF')
  for (const c of clips) {
    const old = field('T76/interventions-files').find(r=>r.label===c.label)
    assert.equal(c.sim32_sha256,old.sha256)
    assert.match(c.diagnostic_sha256,/^[a-f0-9]{64}$/)
    assert.notEqual(c.diagnostic_sha256,c.sim32_sha256)
  }
})

test('all eight attempts retain the T85 operation multiset, with selected reads from the diagnostic layer',()=>{
  const prior = field('T85/ordinary-readers'), [op] = field('T85/ordinary-operations')
  assert.equal(op.reports,'0,50')
  assert.deepEqual(readers.map(r=>[r.series,r.arm,r.profile].join('/')),[
    '82/F/N1','81/F/N1','01/S32/N1','01/D/D74','01/EF/EF','01/DEF/DEF','01/E/E','01/F/F','02/S32/N1','02/D/D'])
  const base = prior.find(r=>r.series==='82')
  for (const [i,r] of readers.entries()) {
    const cols = 'exit ended mismatches crash warnings checksum_warnings tracebacks errors spawns'
    assert.deepEqual(pick(r,cols),pick(base,cols))
    const selected = i<2||r.arm==='S32'?'':r.arm
    for (const c of 'DEF') assert.equal(r[c],selected.includes(c)?'diagnostic':'sim32')
    assert.deepEqual(num(r,'sim32 diagnostic'),[+op.residual_ops-selected.length,selected.length])
    assert.equal(r.operations_sha256,readers[0].operations_sha256)
    assert.deepEqual(num(r,'meshes_delta projectiles_delta'),[Number(i>=1&&i<=3),Number(i===1)])
    assert.equal(+r.stats,+base.stats + +r.meshes_delta + +r.projectiles_delta)
    if (i<2) {
      const old = prior.find(o=>o.series===r.series)
      assert.equal(r.receipt_sha256,old.receipt_sha256)
      assert.equal(r.stats,old.stats)
    }
    for (const other of readers) assert.equal(r.receipt_sha256===other.receipt_sha256,r.arm===other.arm)
  }
  assert.equal(readers[7].receipt_sha256,field('T76/identity-streams').find(r=>r.provider==='C').receipt_sha256)
})

test('the control files, common endpoints, reported checks and extra D tail stay distinct',()=>{
  const historical = index([...table('../T78/stationary-streams'),...table('../T80/streams')])
  const states = table('../T80/states')
  const files = 'states_sha256 checks_sha256 views_sha256 entries_sha256 registry_sha256'
  const live = 'live_states_sha256 live_views_sha256 live_entries_sha256'
  for (const r of [R1,C1,N1]) assert.deepEqual(pick(r,files),pick(historical[r.profile],files))
  for (const r of [R1,N1]) {
    assert.deepEqual(pick(r,live),pick(historical[r.profile],live))
    for (const t of [60,72]) assert.equal(r['state'+t],states[t][r.profile])
  }
  assert.deepEqual(Object.keys(profiles),Object.keys(sources))
  for (const r of Object.values(profiles)) {
    const p = sources[r.profile], extra = r===D74
    assert.deepEqual(num(r,'states checks views entries registry extra_e extra_n'),
      [73,2,extra?75:74,extra?19754:19468,5334,extra?151:0,extra?135:0])
    assert.equal(r.registry_sha256,R1.registry_sha256)
    assert.equal(r.check0,R1.check0)
    assert.equal(sha('0 '+r.check0+'\r\n50 '+r.check50+'\r\n'),r.checks_sha256)
    const end = p==='D'||p==='DEF'?D:r===R1||r===C1?r:N1
    assert.equal(r.check50,end.check50)
    assert.deepEqual(pick(r,'state60 view60_sha256'),pick(end,'state60 view60_sha256'))
    assert.deepEqual(pick(r,'state72 view73_sha256'),pick(r===C1?N1:end,'state72 view73_sha256'))
    const bounds = last => {
      const all = '5-'+last
      return [r===R1?'-':all,({C1:'5-71',N1:'-',E:'5-45',F:'5-37',EF:'5-37'})[p]??all,
        p==='D'?'-':p==='DEF'?'5-37':all]
    }
    for (const [f,t] of [['states',72],['views',73]])
      assert.deepEqual(['R','S32','D'].map(b=>r[f+'_'+b]),bounds(t))
  }
  assert.equal(new Set([R1,C1,N1,D].map(r=>r.check50)).size,4)
  assert.deepEqual(pick(D74,live),pick(D,live))
  assert.deepEqual(pick(D74,'states_sha256 checks_sha256 view_prefix_sha256 entry_prefix_sha256 registry_sha256'),pick(D,files))
  for (const k of ['views_sha256','entries_sha256']) assert.notEqual(D74[k],D[k])
  for (const k of ['view74_sha256','extra_entries_sha256']) assert.match(D74[k],/^[a-f0-9]{64}$/)
})

function expand(rows) {
  const keys = new Map()
  for (const row of rows) for (let t=+row.first;t<=+row.last;t++) {
    const k = row.lane+row.id_hex+'/'+t
    assert(!keys.has(k),k)
    keys.set(k,{row,t})
  }
  return keys
}
const attribution = expand(table('../T87/attribution'))
const changed = expand(effects)
function value(k,p) {
  const r = changed.get(k)?.row
  return r?[1,2,3].find(i=>r['third'+i].split(',').includes(p))??0:0
}

test('the joint result selects D or EF on every changed update, with four distinct E/F cases',()=>{
  const count = {}
  for (const [k,{row}] of changed) {
    assert.equal(attribution.get(k).row.pass,row.group)
    const parts = pick(row,'third1 third2 third3').filter(p=>p!=='-').flatMap(p=>p.split(','))
    assert(parts.every(p=>arms.includes(p)) && new Set(parts).size===parts.length)
    const [d,ef,both,e,f] = arms.map(p=>value(k,p))
    assert.equal(both,d||ef)
    if (row.group==='03D') assert.deepEqual([d,ef,e,f],[1,0,0,0])
    else {
      assert.equal(row.group,'03EF')
      assert.equal(d,0)
      const code = [ef,e,f].join('')
      count[code]=(count[code]??0)+1
    }
  }
  assert.deepEqual(count,{'123':93,'012':1,'010':13,'101':1})
  assert.equal(value('e00000061/37','EF'),0)
  assert.equal(value('e50000006/35','F'),1)
})

test('the paired comparisons close all open C12 rows and account for both horizons without gains or losses',()=>{
  const prior = field('T85/ordinary-coverage')
  assert.equal(coverage.length,2*Object.keys(sources).length)
  for (const [i,interval] of ['live','later'].entries()) {
    const group = index(coverage.filter(r=>r.interval===interval))
    assert.deepEqual(Object.keys(group),Object.keys(sources))
    const rows = [...attribution].filter(([,a])=>(a.t<=60)===(i===0))
    const select = fn => rows.filter(([,a])=>fn(a.row)).map(([k])=>k)
    const open = select(r=>r.link==='open'), fixed = select(r=>r.link==='fixed')
    const wrong = select(r=>['same_S','open'].includes(r.link))
    const d = select(r=>r.pass==='03D'), ef = select(r=>r.pass==='03EF')
    assert.deepEqual([open.length,fixed.length,wrong.length,d.length,ef.length],
      i?[78,11,231,50,37]:[288,56,971,185,166])
    const unchanged = ['03A','06HIJKL','05PQ','05BCN'].map(pass=>select(r=>r.pass===pass))
    assert.deepEqual(unchanged.map(keys=>keys.length),i?[44,39,26,35]:[224,186,110,100])
    assert(unchanged.flat().every(k=>wrong.includes(k)&&!changed.has(k)))
    assert.deepEqual([d,ef,unchanged[2]].map(keys=>keys.filter(k=>open.includes(k)).length),
      i?[26,26,26]:[110,110,68])
    const n = group.N1
    assert.equal(group.C1.open_sha256,n.open_sha256)
    assert.equal(group.C1.other_sha256,n.other_sha256)
    assert.notEqual(group.C1.fixed_sha256,n.fixed_sha256)
    assert.equal(group.R1.fixed_sha256,n.fixed_sha256)
    for (const [name,p] of Object.entries(sources)) {
      const row = group[name], total = +prior[i].entries
      const restored = p==='R1'?wrong.length:0, lost = p==='C1'?fixed.length:0
      const count = keys => keys.filter(k=>value(k,p)).length
      const x = count(d), y = count(ef), third = count(wrong)
      assert.equal(x+y,third)
      assert.deepEqual(num(row,'rows equal restored lost retained third'),
        [total,total-wrong.length-lost,restored,lost,wrong.length-restored-third,third])
      assert.deepEqual(num(row,'D_retained D_third EF_retained EF_third'),
        [p==='R1'?0:d.length-x,x,p==='R1'?0:ef.length-y,y])
      if (p!=='R1') assert.equal(row.other_sha256,n.other_sha256)
      if (p!=='C1') assert.equal(row.fixed_sha256,n.fixed_sha256)
      for (const [key,subset] of [['D_sha256',d],['EF_sha256',ef],['open_sha256',open]]) {
        for (const [other,q] of Object.entries(sources)) {
          const same = (p==='R1')===(q==='R1')&&subset.every(k=>value(k,p)===value(k,q))
          assert.equal(row[key]===group[other][key],same,interval+' '+key+' '+name+' '+other)
        }
      }
    }
    assert.deepEqual(arms.map(p=>+group[p].third),i?[46,0,46,0,0]:[185,94,279,107,95])
  }
})
