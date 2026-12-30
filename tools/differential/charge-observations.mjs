import assert from 'node:assert/strict'
import { table } from './tables.mjs'

export const chargeFields={
  spawn:'entity unit army x y z layer health',order:'entity target x y z',health:'entity health dead gone',
  bind:'entity count label emitter create',emit:'entity serial kind selector army effect',
  launch:'entity serial kind selector target x y z',named:'entity stage serial x y z',
  clock:'entity stage serial source seconds duration fraction rate heading pitch',
  pose:'entity stage serial x y z w qx qy qz vx vy vz',
  point:'entity slot stage serial x y z forwardX forwardY forwardZ',missing:'entity slot stage serial',
  birth:'entity serial projectile x y z w qx qy qz vx vy vz tx ty tz',absent:'entity serial'
}
export const chargeProbes=Object.keys(chargeFields).filter(k=>!['spawn','order','health'].includes(k))
const read=name=>table(new URL('../../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const dispatch=read('T454/dispatch')
const launches=read('T241/launch').filter(r=>r.trial==='uab2204')
const finite=v=>assert(v.trim()&&Number.isFinite(Math.fround(+v)))
const bool=v=>assert(v==='true'||v==='false')
function word(value){
  finite(String(value))
  const b=Buffer.alloc(4)
  b.writeFloatBE(+value)
  return b.toString('hex')
}
const words=values=>values.every(v=>v==='-')?null:values.map(word).join(' ')

// Compare against the independent T241 calls as well as the paired script.
// The predicted muzzle quaternion is not a measured projectile orientation.
function evidence(job,effects,shots,polls){
  const groups={}
  for(const slot of [16,18,17]){
    const selector=job.selectors[slot]
    const calls=effects.filter(c=>c.kind==='string'&&c.selector===selector)
    const linked=calls.filter(c=>c.xyz&&c.xyz===c.named)
    const expected=dispatch.filter(r=>+r.slot===slot)
    const matching=test=>expected.filter(r=>{
      const c=effects[+r.seq-1]
      return c&&c.tick===+r.tick&&c.selector===selector&&c.kind==='string'&&
        c.army==='1'&&c.effect===r.effect&&test(c,r)
    }).length
    groups[slot]={selector,expected:expected.length,calls:calls.length,linked:linked.length,
      ordered:matching(()=>true),controls:matching((c,r)=>c.phase===r.phase&&c.aim===r.yaw+' '+r.pitch),
      positions:matching((c,r)=>c.xyz===r.observedXYZ&&c.named===c.xyz),
      directions:matching((c,r)=>c.forward===r.observedForward)}
  }
  const births=shots.filter(s=>s.birth)
  const unlinked=shots.filter(s=>s.kind!=='string'||s.selector!==job.selectors[17]||!s.xyz||s.xyz!==s.named)
  const exact=launches.filter((r,i)=>{
    const s=shots[i]
    return s?.tick===+r.tick&&s.kind==='string'&&s.selector===r.selector&&
      s.xyz===r.muzzleXYZ&&s.named===s.xyz&&s.forward===r.signedForward&&
      s.body===r.bodyXYZ_WXYZ&&s.aim===r.headingPitch&&s.targetXYZ===r.targetXYZ&&
      s.birth===r.birthXYZ_WXYZ&&s.velocity===r.birthVelocity&&s.birthTarget===r.birthTargetXYZ
  }).length
  const hold=polls.find(p=>p.phase==='42820000')?.tick??null
  return {polls:polls.length,hold,held:hold===27&&polls.filter(p=>p.tick>=27).every(p=>p.phase==='42820000'),
    effects:effects.length,groups,shots:shots.length,births:births.length,exact,
    ...(unlinked.length?{unlinked:unlinked.map(s=>s.serial)}:{}),
    firstDispatch:effects[0]??null,firstLaunch:shots[0]??null}
}

function inspect(job,rows){
  let i=0,healthTick=5,ordered=false
  const contexts=[],effects=[],shots=[],polls=[]
  const peek=()=>rows[i]?.marker.split('|')[0]
  function take(t,stage,expected=[],context={}){
    const row=rows[i]
    assert.equal(row?.tick,String(t),'missing '+stage+' at '+t)
    const [key,...values]=row.marker.split('|')
    assert.equal(key,stage)
    assert.equal(values.length,chargeFields[stage].split(' ').length)
    assert.deepEqual(values.slice(0,expected.length),expected.map(String))
    contexts[i++]={entity:values[0],...context}
    return values.slice(expected.length)
  }
  function spawn(...expected){
    const [id,...fields]=take(5,'spawn')
    assert.match(id,/^\d+$/)
    const hp=fields.pop()
    assert(+hp>0)
    assert.deepEqual(fields,expected.map(String))
    return id
  }
  const id=spawn(job.unit,1,112,16,80,'Land'),victim=spawn(job.enemy,2,120,32,94,'Air')
  assert.notEqual(id,victim)
  let bind=null
  if(job.probe){
    const [count,label,emitter,create]=take(5,'bind',[id])
    assert.match(count,/^\d+$/)
    bool(emitter)
    bool(create)
    bind={count:+count,label,emitter:emitter==='true',create:create==='true'}
  }
  const paths=new Map()
  for(const path of Object.values(job.paths))path.forEach((n,i)=>paths.set(n,path.slice(0,i+1)))
  function sample(t,stage,serial,context){
    const {input,slot}=context
    const prefix=[id,stage,serial]
    const [source,s,d,f,r,h,p]=take(t,'clock',prefix,context)
    const clock=words([s,d,f,r])
    if(clock)assert(+d>0)
    const phase=clock?word(+s*Math.fround((job.frames-1)/+d)):null
    Object.assign(input,{source,clock,phase,aim:words([h,p])})
    const pose=take(t,'pose',prefix,context)
    pose.forEach(finite)
    input.body=words(pose.slice(0,7))
    for(const n of job.route){
      const missing=n>=bind.count
      const values=take(t,missing?'missing':'point',[id,n,stage,serial],
        {slot:n,path:paths.get(n),selector:job.selectors[n],input})
      values.forEach(finite)
      if(!missing&&n===slot){
        input.xyz=words(values.slice(0,3))
        input.forward=words(values.slice(3))
      }
    }
    if(stage!=='poll')input.named=words(take(t,'named',prefix,context))
  }
  function call(t,stage){
    const emitter=stage==='emit',list=emitter?effects:shots,serial=list.length+1
    assert(emitter?bind.emitter:bind.create)
    const input={tick:t,stage,serial,weapon:job.label}
    const [kind,selector,...args]=take(t,stage,[id,serial],{input})
    const context=contexts[i-1]
    Object.assign(input,{kind,selector})
    const slot=job.route.find(n=>job.selectors[n]===selector)
    Object.assign(context,{selector,slot,path:paths.get(slot)})
    if(emitter){
      const [army,effect]=args
      Object.assign(input,{army,effect})
    }else{
      const [target,...xyz]=args
      Object.assign(input,{target,targetXYZ:words(xyz)})
    }
    sample(t,stage,serial,context)
    list.push(input)
    if(!emitter){
      while(peek()==='emit')call(t,'emit')
      if(peek()==='absent')take(t,'absent',[id,serial],context)
      else{
        const [projectile,...values]=take(t,'birth',[id,serial],context)
        assert.match(projectile,/^\d+$/)
        values.slice(0,10).forEach(finite)
        Object.assign(input,{projectile,birth:words(values.slice(0,7)),velocity:words(values.slice(7,10)),
          birthTarget:words(values.slice(10))})
      }
    }
  }
  while(i<rows.length-1){
    const t=+rows[i].tick,stage=peek()
    if(stage==='order'){
      assert(!ordered&&healthTick===job.order)
      take(job.order,stage,[id,victim,104,16,94])
      ordered=true
    }else if(stage==='health'){
      const [hp,dead,gone]=take(healthTick++,stage,[victim])
      bool(dead)
      bool(gone)
      if(gone==='true')assert.equal(hp,'-')
      else finite(hp)
      if(job.probe){
        const input={tick:t,stage:'poll',serial:0}
        sample(t,'poll',0,{input})
        polls.push(input)
      }
    }else{
      assert(job.probe&&ordered&&(stage==='emit'||stage==='launch'))
      call(t,stage)
    }
  }
  assert(ordered&&healthTick===job.cap-1)
  const target=shots.filter(c=>c.target===victim).length
  return {owners:new Map([[id,job.unit],[victim,job.enemy]]),describe:i=>contexts[i],
    facts:bind?{bind,target,...evidence(job,effects,shots,polls)}:null}
}

export function inspectCharge(job,left,right){
  const a=inspect(job,left)
  let candidate
  try {
    candidate=inspect(job,right).facts
  } catch(error) {
    if(!(error instanceof assert.AssertionError))throw error
    // Keep malformed candidate streams in the ordinary ordered comparison.
    candidate=null
  }
  // Count a callback once. A side branch sampled for diagnosis is not
  // part of the WepFocus path, even when the two are observed together.
  const consumers={},affected=new Set()
  for(let i=0;i<left.length;i++){
    const {input,slot}=a.describe(i)??{}
    if(!input||!left[i].marker.startsWith(input.stage+'|'))continue
    const key=input.stage+'/'+slot
    const count=consumers[key]??={rows:0,different:0,first:null}
    count.rows++
  }
  function difference(i,delta){
    const input=a.describe(i)?.input
    if(!input||input.stage==='poll'||affected.has(input)||['birth','absent'].includes(delta.stage))return
    const slot=job.route.find(n=>job.selectors[n]===input.selector)
    if(delta.slot!==undefined&&!job.paths[slot]?.includes(delta.slot))return
    const count=consumers[input.stage+'/'+slot]
    if(!count)return
    affected.add(input)
    count.different++
    count.first??=delta
  }
  return {owners:a.owners,describe:a.describe,difference,summary:{reference:a.facts,candidate,consumers}}
}

const bound=(job,f)=>f?.bind.label===job.label&&f.bind.count===job.count
const released=(job,f)=>bound(job,f)&&f.bind.create&&!f.unlinked

export function activateCharge(job,events,add){
  const {reference:a,candidate:b,consumers}=events.charge
  for(const [slot,selector] of Object.entries(job.selectors)){
    const count=consumers['emit/'+slot]
    const linked=f=>bound(job,f)&&f.bind.emitter&&f.groups[slot].linked===count?.rows
    add(job.unit,'attachment','emit',selector+' at emitter request',
      count?.different||linked(a)&&linked(b)?count:null)
  }
  const shot=consumers['launch/17']
  const linked=shot&&released(job,a)&&released(job,b)
  add(job.unit,'attachment','launch','WepFocus before creation',shot?.different||linked?shot:null)
  add(job.unit,'targeting','launch','ordered aircraft at request',linked&&a.target&&b.target?events.byStage.launch:null)
  add(job.unit,'weapons','birth','AAFizz returned projectile',linked&&a.births&&b.births?events.byStage.birth:null)
}

export function chargeSummary(trials,pairs){
  const group=trials.filter(t=>t.job.kind==='charge')
  if(!group.length)return
  const probe=group.find(t=>t.job.probe)
  const pair=pairs.find(p=>p.probe===probe?.job.id)
  const {job}=group[0],{model,clip}=job
  const reads=group.flatMap(t=>[t.reads.reference,t.reads.candidate])
  const loaded=path=>reads.length===4&&reads.every(rows=>rows.some(r=>r.path===path&&+r.reads>0))
  const active=s=>released(job,s)&&s.bind.emitter&&s.held&&s.target===launches.length&&
    s.shots===launches.length&&s.births===launches.length&&
    s.effects===dispatch.length&&Object.values(s.groups).every(g=>g.ordered===g.expected&&g.linked===g.expected)
  const {reference,candidate,consumers}=probe?.events.charge??{}
  const neutral=!!pair?.sameLiveBehavior
  return {neutral,model:loaded(model),clip:loaded(clip),consumers,
    active:neutral&&loaded(model)&&loaded(clip)&&active(reference)&&active(candidate),
    live:neutral&&group.every(t=>t.live),ordered:neutral&&group.every(t=>!t.events.different)}
}
