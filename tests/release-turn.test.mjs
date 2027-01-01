import test from 'node:test'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { generate, familyCases, table } from '../tools/differential/cases.mjs'
import { interpolate, inv, join, rotate } from '../spec/v2/evaluate.mjs'

const fixtures = path => table(new URL('../spec/'+path+'.tsv',import.meta.url))
const rows = name => fixtures('reference/fixtures/T717/'+name)
const plans = familyCases('releaseTurn')
const branches = ['early','late']
const slots = [0,1,3,4,8,9,10,11]
const number = word => Buffer.from(word,'hex').readFloatBE()
const unpack = field => field.replaceAll(' ','').match(/.{8}/g).map(number)
const pack = values => values.map(v=>{
  const b=Buffer.alloc(4)
  b.writeFloatBE(v)
  return b.toString('hex')
}).join('')
const select = (records,key) => records.filter(t=>t.branch===key)
const f = Math.fround

test('T717 locks the redirect to the observed detach and contains no extra orders in the probes',()=>{
  const arms=rows('arms')
  assert.equal(plans.length,4)
  assert.deepEqual(plans.map(c=>generate(c).job.digest),arms.map(t=>t.script))
  assert.deepEqual(arms.map(t=>t.id),plans.map(t=>t.id))
  for(const [i,c] of plans.entries()){
    const {job}=generate(c)
    const branch=branches[i>>1]
    const delay=branch==='early'?5:9
    assert.deepEqual([job.cap,c.field,c.probe,c.turn],[380,'syrtis',Boolean(i%2),delay])
    const a=arms[i]
    assert.deepEqual([a.states,a.views,a.entries,a.computed,a.stored,a.common,a.results],
      ['381','381','12129','8','8','12','-,-'])
    assert.deepEqual(a.beatAtAdvance.split(',').map(t=>+t.split('@')[0]),[0,50,100,150,200,250,300,350])
    const orders=select(rows('orders'),branch).filter(t=>t.scope==='common')
    const detach=orders.find(t=>t.stage==='detach')
    assert.equal(detach.tick,'252')
    assert(orders.every(t=>+t.delay===+t.tick-detach.tick))
    assert.deepEqual(orders.filter(t=>['move','redirect','halt'].includes(t.stage)).map(t=>[t.stage,+t.delay,t.args]),[
      ['move',1,'2|334|36.890625|198'],['redirect',delay,'2|310|36.9453125|198'],['halt',80,'2']])
    for(const patch of [{turn:8},{field:'flat'},{probe:!c.probe},{turn:undefined}])
      assert.throws(()=>generate({...c,...patch}))
  }
})

function readChannels(){
  const channels=new Map()
  const roots=rows('roots')
  const movement=fixtures('v2/attachments/movement-values')
  const release=fixtures('reference/fixtures/T700/values')
  for(const c of rows('controls')){
    const {group,slot,frames,refSha256}=c
    const row=+slot<2?roots.find(v=>v.group===group&&v.slot===slot):
      group==='426'?movement.find(v=>v.sha256===refSha256):release.find(v=>v.group===group&&v.slot===slot)
    assert.equal(row.refSha256??row.sha256,refSha256)
    assert.equal(row.frames,frames)
    const fields=['X','Y','Z','QW','QX','QY','QZ'].map(k=>row[k].split(',').map(number))
    assert(fields.every(xs=>xs.length===1||xs.length===+frames))
    const key=(_,i)=>fields.map(xs=>xs.length===1?xs[0]:xs[i])
    const b=Buffer.alloc(frames*28)
    for(let i=0;i<frames;i++) key(slot,i).forEach((v,j)=>b.writeFloatLE(v,28*i+4*j))
    assert.equal(hash('sha256',b),refSha256)
    const scale=v=>v.map((n,j)=>j<3?f(n*number(c.scaleBits)):n)
    assert.equal(c.scaleBits,'3d4ccccd')
    const rest=unpack(c.restXYZ_WXYZ)
    const scaled=scale(rest)
    assert.deepEqual(scaled,unpack(c.scaledXYZ_WXYZ))
    channels.set(group+'/'+slot,{rest,scaled,scale,key,frames:+frames,duration:number(c.secondsBits),parent:c.parent})
  }
  assert.equal(channels.size,24)
  return channels
}

test('T717 replays both controllers, including the fractional phase and final hold at every supplied stage',()=>{
  const channels=readChannels(),actions=rows('actions'),stages=rows('stages'),samples=rows('samples')
  const visited=new Set()
  assert.equal(samples.length,33)
  assert.equal(stages.length,8*samples.length)
  assert.equal(actions.length,144)
  for(const sample of samples){
    const {branch,serial,tick,call}=sample
    const rig=select(stages,branch).filter(t=>t.serial===serial)
    assert.deepEqual(rig.map(t=>+t.slot),slots)
    const body=select(samples,branch).find(t=>t.serial===rig[0].owner)
    assert.equal(+body.serial,+serial+(call==='contact'?1:0))
    const world=new Map([['-1',unpack(body.body)]])
    const clocks=[sample.transport,sample.walk].filter(t=>!t.startsWith('-')).map(s=>s.split('|').map(Number))
    for(const s of rig){
      const {slot,parent}=s
      assert.deepEqual([s.tick,s.call,s.owner],[tick,call,body.serial])
      const ids=[s.first,s.second].filter(t=>t!=='-')
      assert.equal(ids.length,clocks.length)
      let local
      for(const [i,id] of ids.entries()){
        const action=actions[id-1]
        visited.add(id)
        assert.equal(action.row,id)
        const [time,duration]=clocks[i]
        const group=i?'426':duration===2.5?'424':'425'
        const c=channels.get(group+'/'+slot)
        assert.deepEqual([action.group,c.parent,c.duration],[group,parent,duration])
        const phase=Math.min(c.frames-1,f(time*f((c.frames-1)/duration)))
        assert.equal(+action.phase,phase)
        const value=interpolate(c,+slot,phase)
        const delta=c.scale(join(value,inv(c.rest)))
        local=join(delta,local??c.scaled)
        assert.deepEqual([pack(value),pack(delta),pack(local)],[action.raw,action.delta,action.local])
      }
      const pose=join(local,world.get(parent))
      world.set(slot,pose)
      assert.equal(pack(local),s.localXYZ_WXYZ)
      assert.equal(pack(pose),s.worldXYZ_WXYZ)
      assert.equal(pack([...pose.slice(0,3),...rotate([0,0,1],pose.slice(3))]),s.xyzForward)
    }
  }
  assert.equal(visited.size,actions.length)
})

test('T717 distinguishes the detector frame, actual callback and script poll',()=>{
  const timeline=rows('timeline')
  for(const branch of branches){
    const samples=select(timeline,branch)
    assert.equal(samples.length,88)
    assert(samples.every((s,i)=>+s.detector===257+i&&+s.tick===258+i))
    const both=samples.filter(t=>t.second!=='-')
    assert.equal(both.length,85)
    assert(both.every(t=>t.first.startsWith('425@')&&t.second.startsWith('426@')))
    assert.equal(both.filter(t=>t.first==='425@10').length,83)
    const low=both.flatMap(t=>['left','right'].filter(k=>number(t[k])<.1).map(k=>[+t.detector,k]))
    assert.deepEqual(low,branch==='early'?[]:[[258,'left']])
  }
  const contacts=rows('contacts')
  assert(contacts.every(t=>t.branch==='late'&&t.tick==='258'&&t.serial==='257'))
  assert.deepEqual(contacts.map(t=>t.stage),['collision','read','read','tread'])
  const sample=select(rows('samples'),'late').find(t=>t.call==='contact')
  const foot=select(rows('stages'),'late').find(t=>t.serial===sample.serial&&t.slot==='10')
  const actions=rows('actions')
  assert.deepEqual([foot.first,foot.second].map(i=>actions[i-1].phase),['6','9.122958183288574'])
  const xyz=unpack(foot.xyzForward).slice(0,3)
  const body=unpack(sample.body)
  const local=rotate(xyz.map((v,i)=>f(v-body[i])),[body[3],...body.slice(4).map(v=>-v)])
  for(const [i,entry] of contacts.slice(0,3).entries()){
    const [name,...position]=entry.args.split('|')
    assert.equal(name,'Left_Foot')
    assert.deepEqual(position.map(Number),i?xyz:local)
  }
  assert.equal(contacts.at(-1).args.split('|').at(-2),'4')
})

test('T717 preserves the genuine tread only with the complete release controls',()=>{
  const trials=rows('trials')
  assert.equal(trials.length,20)
  assert(trials.every(t=>t.live==='1'&&t.strict==='0'&&t.draws==='0'&&t.tail!=='-'))
  const probes=trials.filter(t=>+t.overlap>0)
  assert(probes.every(t=>+t.overlap===85&&+t.reads===2*t.contacts&&t.treads===t.contacts))
  assert.deepEqual(probes.map(t=>+t.contacts),[23,29,23,29,0,0,0,1,0,1])
  assert.deepEqual(probes.map(t=>+t.unequal),[3589,3683,3589,3683,1279,2334,0,0,0,0])
  assert.deepEqual(probes.slice(0,6).map(t=>[+t.tick,t.field,+t.slot]),
    [3,3,3,3,10,10].map(slot=>[37,'x',slot]))
  for(const plan of plans){
    const runs=trials.filter(t=>t.id===plan.id)
    assert.deepEqual(runs.map(t=>t.arm),['sim131','arm','landing','full','sim132'])
    assert.equal(runs[0].sha256,runs[1].sha256)
    assert.equal(runs[3].sha256,runs[4].sha256)
    if(!plan.probe)assert(runs.every(t=>+t.unequal===0))
  }
  assert.equal(trials.filter(t=>t.arm==='sim132').reduce((n,t)=>n+ +t.events,0),9102)
})
