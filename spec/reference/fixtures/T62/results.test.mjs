import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {read} from '../T33/revision.mjs'
import edition from '../../../forms/sim-29/edition.json' with {type:'json'}
import {cases,scenario,sites} from './plan.mjs'

const tables=['trials','actors','readings','access','checks','warnings']
const data=Object.fromEntries(tables.map(k=>[k,read(import.meta.url,k)]))
const digest=/^[a-f0-9]{64}$/
const hash=s=>createHash('sha256').update(s).digest('hex')
const registry='bf9f898ef792740ecf989204cdb7346c70f7b2e9c96a9a61a07f79ff89b9b4e0'
const ticks=id=>id==='survey1'?[5,9,23,52]:id.endsWith('-1')?[5,15,30,44,45,55,75]:[5,10,25,55]
const rates=r=>[r.energy_out,r.mass_out,r.energy_in,r.mass_in]
const width={ueb0101:8,ueb1101:2,ueb1102:6,ueb1103:2,ueb1105:2,ueb1106:2,ueb1201:6,ueb1301:8,ueb4202:6,ueb5101:1}
const actors=read(import.meta.url,'../T06/actors')
const baseRates={
  ueb0101:[0,0,20,4],ueb1101:[20,0,0,0],ueb1102:[100,0,0,0],ueb1103:[0,2,2,0],
  ueb1105:[0,0,0,0],ueb1106:[0,0,0,0],ueb1201:[500,0,0,0],ueb1301:[2500,0,0,0],
  ueb4202:[0,0,200,0],ueb5101:[0,0,0,0],
}
const contact={
  '1b':[0,0,175,0],'2b':[0,0,162.5,0],'3b':[0,0,17.5,4],'4a':[541.6669921875,0,0,0],
  '5a':[2656.25,0,0,0],'6a':[0,2.25,2,0],'8b':[0,2,1.875,0],
}

function checkCase(id,d) {
  const [t]=d.trials
  const plan=sites(id)
  const at=ticks(id)
  const pilot=id==='survey1'
  const pair=id.endsWith('-1')
  const stop=pair?90:75
  const expected=plan.filter(p=>p.removed).length
  assert.equal(t.script_sha256,pilot?'3e30b011b89704471628967ff17a2f667ba618b0b5c7506aace31696f9d04da8':hash(scenario(id)))
  assert.equal(t.manifest_sha256,edition.manifest_sha256)
  assert.equal(t.match_sha256,'7d8d320fbc58c62833bce36140a244306402fc7baf1d68dcca9fea96ae625c43')
  assert.match(t.replay_sha256,digest)
  assert.deepEqual([+t.limit,+t.end,t.result,+t.roles,+t.registry],[stop,stop,'stop',2,5334])
  assert.equal(+t.final_tick,at.at(-1))
  assert.equal(+t.create_done,pair?8:plan.length)
  assert.deepEqual([+t.removed,+t.absent,+t.statuses],[expected,expected*3,plan.length*at.length-expected*3])
  assert.deepEqual([+t.server_states,+t.reader_states,+t.server_checks,+t.reader_checks],
    [stop+1,+t.advances+3,2,Math.ceil((+t.advances+3)/50)])
  assert.ok(+t.bytes>0 && +t.advances>=stop && +t.advances<=stop+99)
  assert.ok(+t.last_report_after>=50 && +t.last_report_after<+t.advances && +t.last_report_after<=177)
  assert.deepEqual([t.reports,t.state_diffs,t.check_diffs,t.native_mismatches],['2','0','0','0'])
  const [access]=d.access
  assert.deepEqual([t.tool_manifest,t.package_count,access.registry_digest],['1','7',registry])
  assert.deepEqual([access.tools,access.maps,access.recording,access.runtime],['1','7','1','8'])
  assert.ok(+access.content>0 && +access.packages>0 && +access.access_count>+access.packages+Number(access.content)+17)
  assert.equal(d.warnings.length,2)
  assert.equal(d.checks.length,4)
  for(const [i,role] of ['server','reader'].entries()){
    const w=d.warnings[i]
    assert.deepEqual([w.role,+w.total,+w.preferences,+w.other,w.adjacency,w.other_fault],
      [role,5+i*2,1,4+i*2,'0','0'])
    for(const [k,lane] of ['state','digests'].entries()){
      const r=d.checks[i*2+k]
      assert.deepEqual([r.role,r.lane,r.rows],[role,lane,t[role+(k?'_checks':'_states')]])
      assert.ok(+r.size>+r.rows*(k?32:16))
      assert.match(r.sha256,digest)
    }
  }
  assert.equal(d.actors.length,plan.length)
  assert.equal(d.readings.length,at.length*plan.length)
  for(const [i,p] of plan.entries()){
    const a=d.actors[i]
    assert.deepEqual([a.label,a.id,a.created,+a.x,+a.z],[p.label,p.id,'5',p.x,p.z])
    const hp=actors.find(r=>r.unit===a.id).hp_5
    const w=width[p.id]
    const offset=w===1?0:w===2?-.5:-1.5
    assert.deepEqual([a.layer,a.height,a.complete,a.health,+a.skirt_x,+a.skirt_z,+a.offset_x,+a.offset_z],
      ['Land','16','1',hp,w,w,offset,offset])
    assert.deepEqual([a.id_type,a.numeric_id],pilot?['-','false']:['string','true'])
    for(const [j,beat] of at.entries()){
      const r=d.readings[j*plan.length+i]
      const gone=p.removed && beat>=45
      assert.deepEqual([r.label,+r.tick,r.present],[a.label,beat,gone?'0':'1'])
      if(gone)assert.deepEqual(rates(r),['-','-','-','-'])
      else {
        const effect=id.endsWith('0-1') && beat<=45 && contact[p.label]
        const idle=a.id==='ueb0101' && beat<44
        const flow=idle?[0,0,0,0]:effect||baseRates[a.id]
        assert.deepEqual(rates(r),flow.map(String),[id,p.label,beat].join('/'))
      }
    }
  }
}

function verify(d) {
  for(const key of ['trials','access'])assert.deepEqual(d[key].map(r=>r.case),cases)
  for(const k of tables)assert.ok(d[k].every(r=>cases.includes(r.case)))
  assert.equal(new Set(d.trials.map(r=>r.replay_sha256)).size,cases.length)
  for(const id of cases){
    checkCase(id,Object.fromEntries(tables.map(k=>[k,d[k].filter(r=>r.case===id)])))
  }
}

test('all field observations agree with the independent controls at each sample',()=>verify(data))
test('the script generator excludes the rejected pilot and unknown modes',()=>{
  for(const id of ['survey1','ab3-1','ba2','ba2-2','../'])assert.throws(()=>scenario(id))
})

for(const [label,change] of [
  ['actor removed',d=>d.actors.pop()],
  ['pilot promoted',d=>d.trials[0].final_tick='55'],
  ['omitted report',d=>d.trials[5].reports='1'],
  ['unobserved operation',d=>d.warnings[3].adjacency='1'],
  ['masked late change',d=>d.readings.find(r=>r.case==='ba0-1'&&r.tick==='55'&&r.label==='1b').energy_in='175'],
  ['lost status',d=>d.readings.shift()],
  ['false disappearance',d=>d.readings[0].present='0'],
  ['variant enrollment',d=>d.actors.at(-1).id='ueb1102'],
  ['missing access',d=>d.access[1].maps='0'],
  ['gap closed',d=>d.actors.find(r=>r.case==='ab2-1'&&r.label==='1b').x='36.5'],
  ['movement of one check',d=>d.trials[2].last_report_after=d.trials[2].advances],
  ['false state equality',d=>d.trials[3].state_diffs='1'],
  ['altered end',d=>d.trials.at(-1).result='victory'],
  ['recording substituted',d=>d.trials[4].replay_sha256=d.trials[3].replay_sha256],
  ['missing trace',d=>d.checks.pop()],
]) {
  test('T62 detects ' + label,()=>{
    const d=structuredClone(data)
    change(d)
    assert.throws(()=>verify(d),assert.AssertionError)
  })
}
