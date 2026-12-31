import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { hash } from 'node:crypto'
import { table } from '../tools/differential/tables.mjs'
import { simulationFrames } from './helpers/attachment-frames.mjs'
import { rotate } from '../spec/v2/evaluate.mjs'

const base=file=>new URL('../spec/reference/fixtures/'+file,import.meta.url)
const rows=file=>table(base('T612/'+file+'.tsv'))
const lab=name=>rows('fourteen/'+name)
const scalar=v=>Buffer.from(v,'hex').readFloatBE()
const decode=s=>s.split(' ').map(scalar)
const hex=v=>{
  const b=Buffer.alloc(4)
  return v.map(x=>{b.writeFloatBE(x);return b.toString('hex')}).join(' ')
}
const f=Math.fround

test('T612 recovers both Fourteen lane counters without shifting any live or shutdown state',()=>{
  const {readers}=JSON.parse(readFileSync(base('T602/fourteen.json'),'utf8'))
  const sample=rows('playback')
  assert.equal(sample.length,4)
  for(const [writer,current,original]of [['ref','refOnPlayer','refSelf'],['player','playerSelf','playerOnRef']]){
    const cases=sample.filter(t=>t.writer===writer)
    assert.deepEqual(cases.map(t=>t.order),['last','first'])
    assert.notEqual(cases[0].file,cases[1].file)
    assert.notEqual(cases[0].init,cases[1].init)
    assert.deepEqual(cases.map(t=>[+t.add12250,+t.remove12290]),[[577,562],[576,561]])
    const action=rows('loads').filter(t=>t.id==='foot-612-ride-a'&&t.path.endsWith('_afold.sca'))
    for(const [i,t]of cases.entries()){
      assert.equal(t.file,action.find(v=>v.arm===(i?'full':'base')).sha256)
      const expected=readers[i?original:current]
      assert.equal(t.engine,expected.exeSHA256)
      assert.equal(t.replay,expected.recording)
      assert.deepEqual([+t.exit,+t.reads,+t.lastBeat,+t.states,+t.checks,+t.results,+t.scriptFaults,+t.adjacency],
        [0,1,17543,17546,351,14,16,24])
      for(const k of ['stateSHA256','checkSHA256','syncSHA256','registrySHA256','lanesSHA256'])
        assert.equal(t[k],expected[k])
    }
  }
})

test('T612 keeps intrusive and neutral probes separate and preserves the missed owner filter',()=>{
  const ledger=lab('ledger')
  assert.equal(ledger.length,17)
  for(const r of ledger){
    assert.match(r.file,/^[\w.-]+$/)
    const raw=readFileSync(base('T612/fourteen/'+r.file))
    assert.equal(raw.length,+r.bytes)
    assert.equal(hash('sha256',raw),r.sha256)
  }
  const results=lab('verification')
  assert.deepEqual(results.map(r=>r.probe),['diag14','diag14','step14','step14','ride14','ride14b'])
  for(const r of results){
    assert.equal(r.through_contact_exact,'1')
    if(r.probe==='diag14'){
      assert.deepEqual([r.whole_run_exact,+r.mismatches,+r.first_state,+r.first_check,+r.first_lanes,+r.first_sync],
        ['0',105,12287,12300,12306,12415])
    }else assert.deepEqual([r.status,r.whole_run_exact,r.mismatches],['0','1','0'])
  }
  const transfer=lab('transfer')
  assert.deepEqual(transfer.slice(-3).map(t=>[+t.tick,t.event,t.selector]),
    [[12245,'beam','42'],[12255,'stop','-'],[12255,'attached','Attachpoint_Lrg_01']])
})

function poseBase(row){
  const raw=decode(row.body_xyz_wxyz)
  const v=decode(row.velocity),q=raw.slice(3)
  const norm=f(1/f(Math.sqrt(q.map(x=>f(x*x)).reduce((a,b)=>f(a+b)))))
  return [...v.map((x,i)=>f(x+raw[i])),...q.map(x=>f(x*norm))]
}

function screenedFold(rig){
  const tracks=[],keys=[]
  for(const r of rows('channels').filter(r=>r.group==='239')){
    const axes=['X','Y','Z','QW','QX','QY','QZ'].map(k=>r[k].split(',').map(scalar))
    const values=Array.from({length:+r.frames},(_,i)=>axes.map(a=>a.length===1?a[0]:a[i]))
    const out=Buffer.alloc(values.length*28)
    values.flat().forEach((v,i)=>out.writeFloatLE(v,i*4))
    assert.equal(hash('sha256',out),r.refSha256)
    tracks.push(rig[+r.slot].name)
    keys.push(values)
  }
  assert.equal(tracks.length,7)
  return {tracks,frames:81,key:(k,i)=>keys[k][i]}
}

test('T612 projects 1,620 measured components through walking, folding, hold and attachment',()=>{
  const frames=simulationFrames('sim-119'),id='url0001'
  const fold={reference:screenedFold(frames.rig(id)),player:frames.action(id,'afold')}
  const walk=frames.action(id,'awalk02'),passage=lab('passage')
  const installed=simulationFrames('sim-120')
  const playback=new Map([[walk,installed.action(id,'awalk02')],[fold.reference,installed.action(id,'afold')]])
  const pickup=lab('pickup').filter(t=>t.stage==='high')
  const samples=[...lab('stages'),...lab('attachment')]
  assert.equal(new Set(samples.map(t=>[t.tick,t.provider,t.slot].join('/'))).size,270)
  const at=tick=>pickup.find(r=>+r.tick===tick)
  assert.equal(at(12250).walk_phase,'418c5fbb')
  assert.deepEqual([12250,12254,12255,12256].map(t=>scalar(at(t).fold_phase)),[3,15,15,18])
  assert.deepEqual([at(12250).count,at(12255).count],['0','1'])
  for(const r of samples){
    const slot=+r.slot,provider=r.provider
    const body=passage.find(t=>t.provider===provider&&t.tick===r.tick)??at(+r.tick)
    const parent=poseBase(body)
    if(body.pose_base_xyz_wxyz)assert.equal(hex(parent),body.pose_base_xyz_wxyz)
    const layers=[]
    if(r.walk_phase&&r.walk_phase!=='-')layers.push([walk,scalar(r.walk_phase)])
    const phase=r.projected_fold_phase??r.fold_phase
    if(phase!=='-'){
      assert.equal(phase,at(+r.tick).fold_phase)
      layers.push([fold[provider],scalar(phase)])
    }
    const result=frames.evaluate(id,slot,parent,layers)
    if(provider==='reference'){
      const active=layers.map(([action,phase])=>[playback.get(action),phase])
      assert.deepEqual(installed.evaluate(id,slot,parent,active),result,r.tick+'/'+r.slot)
    }
    assert.equal(hex(result.local),r.after_fold??r.local_xyz_wxyz)
    assert.equal(hex(result.world),r.computed_world_xyz_wxyz)
    assert.equal(hex(result.observed),r.measured_xyz_forward??r.observed_xyz_forward)
    const raw=decode(body.body_xyz_wxyz)
    const local=rotate(result.world.slice(0,3).map((x,i)=>f(x-raw[i])),[raw[3],-raw[4],-raw[5],-raw[6]])
    assert.equal(hex(local),r.computed_owner_local_xyz??r.owner_local_xyz)
  }
  const y=(tick,provider)=>decode(samples.find(t=>+t.tick===tick&&t.slot==='23'&&t.provider===provider).computed_owner_local_xyz)[1]
  const calls=lab('call')
  for(const provider of ['reference','player']){
    assert(y(12249,provider)>=f(0.1))
    assert.equal(y(12250,provider)<f(0.1),provider==='player')
  }
  assert.equal(calls[0].observed_status,'no-contact')
  assert.deepEqual([calls[1].slot,calls[1].cell_x,calls[1].cell_z,calls[1].seconds],['23','109','31','4'])
  assert.equal(decode(calls[1].callback_local_xyz)[1],y(12250,'player'))
  const estimates=lab('counterfactual')
  const local=slots=>decode(estimates.find(t=>t.reference_fold_slots===slots).projected_owner_local_xyz)[1]
  assert.equal(local('23'),y(12250,'player'))
  assert.equal(local('3,12,16'),y(12250,'reference'))
})
