import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {read,history} from './history.mjs'
import {limits,band,plan} from './envelope.mjs'
import {verify} from './verify.mjs'

const here = import.meta.dirname
const prior = name => read(join(here,'..'),name)
const pins = {
  metrics:'9ff1644f5760a3be46e3079e4fefc294428f2b8eccd8ab93cb3071b130b2728b',
  products:'a6fa256ffc2fb1ae010dc0d80b051a8501a3c8bfd0019f3df00e1e5fcce4b5ed',
  trials:'ee3b186f2919a3768fc48bb86c8ae849d88eac37f6fc9702c93416c12f706098',
  roles:'3afc8968f72a4c9fbd1b35893d8b837e19ec480c50fe0937de46d1f812954348',
  reports:'a470a343c5f10daaa350dc57a5de5622af6c4b121781d92053cdc9ffc7285fcd',
  intervals:'b2236b3ec947e00e58d8dfdb0c96a233b630eb33201391f4866753a6df492c9f',
  activity:'54297b702c1a4cf635c09b2d566fc7be89713033e6b68313a99faee2c41b6d53',
  samples:'4dbae4349ac8fc591f48073171835a2bb4857d046430d97e5c912a8c2d458386',
  delta:'396e55d10eccf89f0bfcbc2ba98290125b6ba153e69126f2d2a7538652c99e47',
}
const data = Object.fromEntries(Object.keys(pins).map(k=>[k,read(here,k)]))
const inputs = prior('T28/products')
const children = prior('T08/children')
test('nine screened tables retain the reviewed bytes after newline normalization',()=>{
  for (const [file,expected] of Object.entries(pins)) {
    const body = readFileSync(join(here,file+'.tsv'),'utf8').replaceAll('\r\n','\n')
    assert.equal(createHash('sha256').update(body).digest('hex'),expected,file)
  }
})

test('opening pairs, controls and delayed orders agree across the earlier tables',()=>{
  const {opening,interaction,controls,delayed} = history(join(here,'..'))
  assert.deepEqual(opening,{changed:35,matching:7,bothMatch:5,empty:12,parents:267,children:380,
    states:4104,differences:486,checks:108,entries:107033})
  assert.deepEqual(interaction,{
    empty:{active:0,states:0,checks:0,play:0},group:{active:16,states:13,checks:10,play:5},
    child:{active:16,states:13,checks:10,play:0},both:{active:19,states:13,checks:10,play:5},
  })
  assert.deepEqual(controls,{early:[4,3,0,0],split:[6,6,6,5],root:[2,0,0,0],single:[2,0,0,0],
    absent:[1,0,0,0],passive:[1,0,0,0],blast:[2,2,2,0],quiet:[2,2,2,0]})
  assert.deepEqual(delayed,[
    ['dsplit','primary','-',121,126,137,138,'-',121,126,137,138,0],
    ['dturn','primary','-',121,125,136,137,'-',121,126,137,138,1],
    ['osplit','primary','145',121,126,211,212,'-',121,126,146,147,-65],
    ['oturn','primary','-',121,126,149,150,'-',121,126,146,147,-3],
    ['dhold','reserved','121',232,235,250,251,'121',232,235,246,247,-4],
    ['ohold','reserved','121',232,235,266,267,'121',232,235,255,256,-11],
  ])
})

test('group extent uses both axes, physical limits, scale and widest child footprint',()=>{
  const group = {size_x:13,size_z:8,footprint_x:10,footprint_z:10,uniform_scale:.25}
  const members = [{footprint_x:2,footprint_z:1},{footprint_x:1,footprint_z:3}]
  assert.deepEqual(limits(group,members),[16,10])
  assert.deepEqual(band(1,2,[16,10]),[8,5])
  for (const v of [0,Infinity,NaN,-1,'-']) assert.throws(()=>limits({...group,uniform_scale:v},members))
  assert.throws(()=>limits({...group,size_z:3},members))
  assert.throws(()=>limits(group,[]))
  assert.throws(()=>band(0,2,[16,10]))
  assert.throws(()=>band(3,2,[16,10]))
  assert.throws(()=>band(1,2,[16,Infinity]))
})

test('plan requires all slots and unique public dimensions for every reachable ID',()=>{
  const model = inputs[0].blueprint.replace('_prop.bp','_lod0.scm')
  const facts = inputs.map((row,i)=>({...row,...data.metrics[i]}))
  const slots = children.filter(s=>s.model===model)
  assert.throws(()=>plan(model,6,slots,facts))
  assert.throws(()=>plan(model,5,slots.slice(1),facts))
  assert.throws(()=>plan(model,5,slots.toReversed(),facts))
  assert.throws(()=>plan(model,5,slots,facts.filter((_,i)=>i!==1)))
  assert.throws(()=>plan(model,5,slots,[...facts,facts[0]]))
  for (const key of ['size_x','size_z','footprint_x','footprint_z','uniform_scale']) {
    const absent = structuredClone(facts)
    delete absent[1][key]
    assert.throws(()=>plan(model,5,slots,absent))
  }
  assert.equal(plan(model,5,slots,facts).length,5)
})

test('live windows, read paths, action samples, payments and controls reconcile',()=>{
  assert.deepEqual(verify(data,inputs,children),{
    live:4008,scheduled:90,states:1086,checks:31,publicTicks:3812,changedTicks:468,
    delays:{dsplit:84,osplit:79,dturn:94,oturn:79,dheld:36,oheld:15},
  })
})

const at = (rows,name,tag)=>rows.find(r=>r.case===name && (!tag || (r.role??r.provider)===tag))
const attacks = {
  'unmeasured parent scale': d=>d.metrics[0].uniform_scale='-',
  'mislabeled child footprint': d=>d.metrics[1].footprint_x='2',
  'unintended child change': d=>d.products[1].after=d.products[2].after,
  'lost live beat': d=>at(d.trials,'dheld').last_beat='359',
  'extra reader source': d=>at(d.trials,'oheld').sources='4',
  'contaminated empty mount': d=>at(d.roles,'droot','empty').overlay_reads='true',
  'observer effect': d=>at(d.roles,'osplit','group-observed').states_sha256=at(d.roles,'osplit','reader').states_sha256,
  'missing overlay': d=>at(d.roles,'dturn','group').overlay_reads='false',
  'unread child': d=>at(d.roles,'dheld','reader').base_reads='110',
  'forced successful exit': d=>at(d.roles,'oheld','group').status='0',
  'unreported mismatch': d=>d.reports.find(r=>r.group_match==='false').group_match='true',
  'misattributed report': d=>d.reports.at(-1).source='0',
  'changed state interval': d=>d.intervals[0].last='101',
  'duplicate interval': d=>d.intervals.push(d.intervals[0]),
  'mistimed split': d=>d.samples.find(r=>r.case==='dquiet'&&r.tick==='100').tick='101',
  'nonexistent activity': d=>at(d.activity,'oquiet','baseline').requests='1',
  'suppressed movement': d=>at(d.activity,'osplit','spaced').first_moving='-',
  'missing sample': d=>d.samples.shift(),
  'unilateral payment': d=>d.samples.at(-1).reclaimed_energy='127',
  'incorrect public tally': d=>at(d.delta,'oturn').samples='99',
  'dropped negative control': d=>d.delta.shift(),
}
for (const [name,change] of Object.entries(attacks)) test('reject '+name,()=>{
  const changed = structuredClone(data)
  change(changed)
  assert.throws(()=>verify(changed,inputs,children),{name:'AssertionError'})
})
