import assert from 'node:assert/strict'
import test from 'node:test'
import { mechanics } from '../tools/differential/coverage.mjs'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { pointCoverage } from '../tools/differential/point-coverage.mjs'

const rows = (set,name)=>table(new URL('../spec/reference/fixtures/'+set+'/'+name+'.tsv',import.meta.url))
const job = generate(familyCases('patrol740').find(t=>t.probe && t.order==='patrol')).job
const unit = job.actor+'/0', prop = job.path+'/0'
const actor = {rows:234,different:0,first:null}
const rock = {rows:31,different:31,first:{tick:5,stage:'point',field:'fx'}}
const sample = {job,live:true,events:{points:{[unit]:actor,[prop]:rock}}}
const compare = trials=>pointCoverage([{id:job.actor,model:'m',scaleBits:'s'}],
  new Map([['m@s',[{chain:[0]}]]]),trials)

test('T740 counts patrol only for enabled orders and keeps the rock out of the unit roster',()=>{
  const all = rows('T306','capabilities')
  assert.equal(all.length,675)
  const eligible = all.filter(t=>mechanics(t).includes('patrol'))
  assert.equal(eligible.length,294)
  assert.deepEqual(eligible,all.filter(t=>t.commands.split(',').includes('RULEUCC_Patrol')))
  const {summary,points,props} = compare([sample])
  assert.deepEqual([summary.rows,summary.differentRows,summary.owners,points.length],[234,0,1,1])
  const [obstacle] = props
  assert.deepEqual([obstacle.field,obstacle.path,obstacle.position,obstacle.chain,obstacle.state],
    ['yard',job.path,job.target,[0],'different'])
  assert.deepEqual(obstacle.cases,[{case:job.id,live:true,state:'different',...rock}])
  const control = {...sample,job:{...job,id:job.id+'-control'},
    events:{points:{[unit]:actor,[prop]:{...rock,different:0,first:null}}}}
  const both = compare([control,sample])
  assert.deepEqual(both.props.map(t=>[t.rows,t.different,t.state]),[[62,31,'different']])
  assert.equal(both.summary.rows,468)
})

test('T740 rejects misplaced or missing environment samples and unknown unit points',()=>{
  const check = (changes,points=sample.events.points)=>compare([{...sample,
    job:{...job,...changes},events:{points}}])
  for(const change of [{kind:'walk'},{field:'syrtis'},{probe:false},{target:[0,0,0]},{path:'/env/other_prop.bp'}]){
    assert.throws(()=>check(change))
  }
  assert.throws(()=>check({},{[unit]:actor}),/missing boulder/)
  assert.throws(()=>check({},{[prop]:{...rock,rows:0}}),/missing boulder/)
  assert.throws(()=>check({},{[prop]:rock,[job.path+'/1']:rock}),/unknown attachment/)
  assert.throws(()=>check({},{[prop]:rock,[job.actor+'/42']:actor}),/unknown attachment/)
  assert.throws(()=>check({},{[prop]:{...rock,first:null}}),/first unequal point/)
})
