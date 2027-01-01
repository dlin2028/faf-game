import test from 'node:test'
import assert from 'node:assert/strict'
import { familyCases, generate, table } from '../tools/differential/cases.mjs'
import { scoutReader } from '../tools/differential/scout.mjs'
import { activation } from '../tools/differential/report.mjs'

const rows=name=>table(new URL('../spec/reference/fixtures/T714/'+name+'.tsv',import.meta.url))
const plans=['scoutCloak','scoutReveal'].flatMap(familyCases)
const trials=rows('trials'),poses=rows('poses'),shots=rows('shots')
const branch=(name,list)=>list.filter(r=>r.branch===name)
const sum=k=>trials.reduce((n,r)=>n+ +r[k],0)

test('T714 regenerates the four scout orders and paired observer scripts',()=>{
  assert.equal(plans.length,8)
  assert.equal(trials.length,8)
  for(const [i,p]of plans.entries()){
    const {job:j,script}=generate(p)
    const r=trials[i]
    assert.deepEqual(generate(j),{job:j,script})
    assert.deepEqual([j.id,j.digest,j.cloak],[r.id,r.script,r.branch])
    assert.deepEqual([j.seed,j.start,j.ground.order,j.cap,j.enemy],[714,30,36,200,'uab0101'])
    assert.equal(j.probe,!!(i%2))
    assert.equal(script.includes("mark('sight'"),j.probe)
    assert.equal(script.includes("mark('gate'"),j.probe)
    assert.equal(script.includes("SetScriptBit('RULEUTC_CloakToggle',false)"),j.cloak!=='visible')
    assert.equal(script.includes("SetScriptBit('RULEUTC_CloakToggle',true)"),j.cloak==='reveal')
    assert.equal(script.includes('IssueMove({row.actor},{64,16,100})'),j.cloak==='move')
    assert.deepEqual([r.states,r.views,r.checks,r.stored,r.live,r.strict],['201','201','5','5','1','0'])
    assert.equal(r.actions,['move','hide'].includes(j.cloak)?'410#1':'-')
    assert.throws(()=>generate({...j,ground:{...j.ground,order:37}}))
    assert.throws(()=>generate({...p,cloak:'other'}))
    assert.throws(()=>generate({...p,actors:[{...p.actors[0],heading:0}]}))
  }
  assert.deepEqual(['states','views','entries','checks','stored','events'].map(sum),[1608,1608,19544,40,40,6086])
})

test('T714 keeps command time, enable requests and observed intel distinct',()=>{
  const sights=rows('sight'),requests=rows('gates')
  assert.equal(requests.length,135)
  assert.equal(sights.length,776)
  for(const [key,down,up,cloaked,moving,attack]of [
    ['visible',0,0,[],[],37],
    ['hide',21,39,[32,40],[40,46],37],
    ['reveal',21,32,[],[],37],
    ['move',21,35,[32,36],[36,58],53]
  ]) {
    const states=branch(key,sights),gates=branch(key,requests)
    assert.deepEqual(gates.filter(r=>r.enabled==='0').map(r=>+r.tick),down?[down]:[])
    if(up)assert.equal(+gates.find(r=>r.enabled==='1').tick,up)
    assert.equal(states.length,194)
    for(const [i,s]of states.entries()){
      const t=i+5
      assert.equal(+s.tick,t)
      const bit=key==='visible'||t<6||(key==='reveal'&&t>=32)
      const hidden=t>=cloaked[0]&&t<cloaked[1]
      const reduced=down&&t>=22&&t<(key==='reveal'?32:up+1)
      assert.deepEqual([s.bit,s.cloak,s.stealth,s.moving,s.attacking],
        [bit,hidden,hidden,t>=moving[0]&&t<moving[1],t>=attack].map(String))
      assert.deepEqual([+s.vision,+s.radar],reduced?[19,32]:[24,40])
    }
  }
})

test('T714 observes the actual muzzle, target coordinate and projectile',()=>{
  const paths=rows('paths'),tree=rows('parents')
  assert.equal(paths.length,4)
  assert.equal(shots.length,211)
  for(const [key,first,n,hp] of [['visible',39,54,2992],['hide',43,52,2996],['reveal',39,54,2992],['move',46,51,3004]]){
    const [path]=branch(key,paths)
    assert.deepEqual([path.index,path.label,path.selector,path.path,+path.calls,+path.births],
      ['1','LaserTurret','Turret_Muzzle','0/1/4/8',n,n])
    const readings=branch(key,rows('health'))
    assert.equal(readings.length,8)
    assert.equal(Buffer.from(readings.at(-1).hp,'hex').readFloatBE(),hp)
    assert.deepEqual(branch(key,rows('samples')).map(r=>+r.tick),[5,29,31,35,40,60,80,100,150,198])
    const group=branch(key,shots)
    assert.equal(group.length,n)
    for(const [i,s] of group.entries()){
      const aim=key==='move'?(i<3?'21':'19'):'18'
      assert.deepEqual([+s.tick,+s.serial,s.selector,s.slot,s.expected,s.before,s.aimSlots],
        [first+i*3,i+1,path.selector,'8',s.victim,s.after,aim])
      for(const [unit,ref,slot,xyz]of [['xsl0101',s.before,'8',s.muzzle],['uab0101',s.target,aim,s.aim]]){
        const pose=poses[+ref-1],route=pose.path.split('/')
        assert.equal(pose.ref,ref)
        assert.match(pose.body,/^[a-f0-9]{56}$/)
        const index=route.indexOf(slot)
        assert(index>=0)
        assert.equal(pose.points.split('/')[index].slice(0,24),xyz)
        let p=slot
        while(p!=='-1'){
          const node=tree.find(t=>t.unit===unit&&t.slot===p)
          assert(route.includes(p)&&+node.parent<+p)
          assert.match(node.scaled_XYZ_WXYZ,/^[a-f0-9]{8}( [a-f0-9]{8}){6}$/)
          p=node.parent
        }
      }
      assert.match(s.birth,/^[a-f0-9]{56}0{24}$/)
      assert.equal(s.birth.slice(0,24),s.muzzle)
    }
  }
})

test('Scout observations reject an invalid radius or mount, and require a neutral pair for credit',()=>{
  const job=generate(plans[3]).job
  const a={id:'xsl0101',entity:'2',index:0,events:{health:{},sight:{rows:194,different:0},gate:{rows:1,different:0}},mounts:[]}
  const reader=scoutReader(job,a,{
    take:(_,kind)=>kind==='gate'?['2','false']:['false','true','true','-1','32','false','false'],
    bool:v=>assert(['true','false'].includes(v)),finite:v=>assert(v.every(x=>Number.isFinite(+x))),
    observe(){},group(){}
  })
  assert.throws(()=>reader.sample(32),assert.AssertionError)
  assert.throws(()=>reader.gate(21),assert.AssertionError)
  a.gates=[{tick:21,index:1,enabled:false}]
  const row={job,events:{fire:[a],points:{}}}
  assert.deepEqual(activation(row),[])
  const credits=()=>activation(row,true).filter(r=>['intel','special'].includes(r.mechanic)).map(r=>r.state)
  assert.deepEqual(credits(),['matched','matched'])
  a.events.gate.different=1
  assert.deepEqual(credits(),['matched','different'])
})
