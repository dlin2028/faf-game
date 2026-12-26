import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readTables,recount} from './first.mjs'

const initial=readTables()
const current=readTables({pairs:'controls.tsv',warnings:'control-warnings.tsv',events:'control-events.tsv'})
const names=['base18','repeat18','roster18','base14','victory14']
const roles=['server','reader']
const visible=(arr,...fields)=>arr.map(row=>fields.map(k=>row[k]))
const digest=/^[0-9a-f]{64}$/

function validate({pairs,warnings,events}) {
  assert.deepEqual(pairs.map(r=>r.trial),names)
  assert.deepEqual(visible(warnings,'trial','role'),names.flatMap(n=>roles.map(role=>[n,role])))
  assert.deepEqual(visible(pairs,'end','outcome','missing','extra','built'),[
    [3447,'incomplete','-',3450,'152,38,21'],
    [3447,'incomplete','-',3450,'152,38,21'],
    [4103,'pass','-','-','173,61,24'],
    [16819,'pass','-','-','1285,241,332,351,330,303,331,309'],
    [28000,'stopped',28000,'-','-']
  ])
  assert.deepEqual(visible(pairs,'firstState','differentStates','firstCheck','differentChecks'),[
    ['-',0,'-',0],['-',0,'-',0],[193,3206,250,64],['-',0,'-',0],[10041,6779,10050,136]
  ])
  let offset=0
  for(const run of pairs){
    const {trial}=run
    const first=trial.endsWith('18')
    const base=pairs[first?0:3]
    const stopped=trial==='victory14'
    const snapshot=initial.pairs.find(row=>row.provider===run.provider && row.case===run.case)
    assert.deepEqual([run.case,run.provider,run.players],[first?'A18':'A14',first?'sim-11':'sim-18',first?3:8])
    assert.equal(run.manifest,snapshot.manifest)
    assert.match(run.match,digest)
    assert.match(run.replay,digest)
    if(trial.startsWith('base'))assert.equal(run.replay,snapshot.replay)
    assert.equal(run.match===base.match,!stopped && trial!=='roster18')
    assert.equal(run.victory,stopped?'eradication':'demoralization')
    assert.equal(run.roster,(trial==='roster18'?'adaptivecheat':'rushcheat')+',easy'.repeat(run.players-1))
    assert.equal(run.registry,5334)
    assert.equal(run.winner,stopped?'-':2)
    assert.equal(run.states,run.end+1)
    assert.equal(run.checks,Math.ceil(run.states/50))
    assert.deepEqual([run.ownStates,run.ownChecks,run.tailStates,run.tailChecks],[0,0,stopped?3:2,0])
    assert.equal(run.covered,run.checks-Number(run.missing!=='-'))
    assert.equal(run.reports,run.covered+Number(run.extra!=='-'))
    for(const role of roles){
      const rows=events.filter(r=>r.trial===trial && r.role===role)
      assert.deepEqual(rows,events.slice(offset,offset+rows.length))
      offset+=rows.length
      assert.ok(rows.every(r=>r.case===run.case && r.provider===run.provider))
      const list=recount(run,role,rows,{stopped,defeated:stopped?[6]:[]})
      assert.deepEqual({trial,...list},warnings.find(r=>r.trial===trial && r.role===role))
      assert.equal(list.kills,first?1:4)
      assert.equal(list.start,Number(first))
      assert.equal(list.location,first?0:stopped?1:3)
      assert.equal(list.earlyLocations,0)
      assert.equal(list.trial_checksum,0)
      if(role!=='server')continue
      const locations=rows.filter(r=>r.kind==='location')
      assert.ok(locations.every(r=>r.previousDefeat!=='-' && r.previousKill<r.previousDefeat))
      assert.equal(new Set(locations.map(r=>r.previousDefeat)).size,locations.length)
      if(first)assert.equal(rows.find(r=>r.kind==='start').line,145)
      if(stopped){
        assert.deepEqual(visible(locations,'line','previousKill','previousDefeat'),[[641,606,640]])
        assert.deepEqual(rows.filter(r=>r.kind==='kill').map(r=>r.line),[346,473,561,606])
      }
    }
  }
  assert.equal(events.length,offset)
}

test('three roster runs and two victory rules have distinct recorded evidence',()=>validate(current))
for(const [label,edit] of [
  ['swapped role',d=>{d.warnings[0].role='reader'}],
  ['missing report',d=>{d.pairs[4].reports++}],
  ['invented result',d=>{d.pairs[4].winner=2}],
  ['incorrect build',d=>{d.pairs[2].manifest=d.pairs[3].manifest}],
  ['wrong first AI',d=>{d.pairs[2].roster=d.pairs[1].roster}],
  ['lost startup line',d=>{d.events.splice(d.events.findIndex(e=>e.kind==='start'),1)}],
  ['crossed defeat',d=>{d.events.find(e=>e.kind==='location').previousDefeat=1}],
  ['omitted kill',d=>{d.warnings[8].kills--}],
  ['unattributed event',d=>{d.events.at(-1).trial='other'}]
]) test('control records reject '+label,()=>{
  const copy=structuredClone(current)
  edit(copy)
  assert.throws(()=>validate(copy))
})
