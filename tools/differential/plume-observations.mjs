import assert from 'node:assert/strict'

const projectile='entity serial projectile x y z w qx qy qz vx vy vz'
export const plumeFields={
  spawn:'entity unit layer x y z health',kill:'entity completion layer',gone:'entity',present:'entity',
  bind:'entity count create damage random',stage:'entity callback reads draws',
  read:'entity serial method kind selector slot draws x y z',
  draw:'entity serial reads lower upper value',
  area:'entity serial reads draws kind radius strength x y z',
  launch:'entity serial reads draws path dx dy dz vx vy vz',
  birth:projectile,next:projectile,absent:'entity serial stage',
  pose:'entity stage serial x y z w qx qy qz',
  clock:'entity stage serial controller seconds duration fraction rate',
  point:'entity slot stage serial x y z forwardX forwardY forwardZ'
}
export const plumeProbes=Object.keys(plumeFields).filter(k=>!['spawn','kill','gone','present'].includes(k))
const finite=xs=>assert(xs.every(v=>v.trim()&&Number.isFinite(Math.fround(+v))))
const same=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>Object.is(+v,+b[i]))
function route(job,slot){
  const path=[]
  for(let n=slot;n>=0;n=job.parents[n])path.unshift(n)
  return path
}

function inspect(job,rows){
  const reads=[],draws=[],shots=[],areas=[],stages=[],context=[],polls=[]
  let i=0,present=false,gone=null
  const stage=()=>rows[i]?.marker.split('|')[0]
  function take(t,key,...prefix){
    const row=rows[i]
    assert.equal(row?.tick,String(t),'missing '+key+' at '+t)
    const [name,...data]=row.marker.split('|')
    assert.equal(name,key)
    assert.equal(data.length,plumeFields[key].split(' ').length)
    assert.deepEqual(data.slice(0,prefix.length),prefix.map(String))
    context[i++]={entity:data[0]}
    return data.slice(prefix.length)
  }
  const [id,unit,layer,x,y,z,hp]=take(5,'spawn')
  assert.match(id,/^\d+$/)
  assert.deepEqual([unit,layer,x,y,z],[job.unit,'Land','112','16','80'])
  assert(+hp>0)
  let bind
  if(job.probe){
    const [count,...flags]=take(5,'bind',id)
    assert.equal(+count,job.parents.length)
    assert(flags.every(v=>v==='true'||v==='false'))
    bind=flags.map(v=>v==='true')
  }
  const describe=(input,slot)=>Object.assign(context[i-1],{input},
    slot===undefined?{}:{slot,selector:job.labels[slot],path:route(job,slot)})
  function frame(t,key,serial,input,slot){
    const body=take(t,'pose',id,key,serial)
    finite(body)
    input.body=body
    describe(input,slot)
    for(const [k,controller] of ['awake','walk','death'].entries()){
      const values=take(t,'clock',id,key,serial,controller)
      describe(input,slot)
      if(values.every(v=>v==='-'))continue
      finite(values)
      const [seconds,duration]=values.map(Number)
      const {frames}=job.actions[[1,2,0][k]]
      input[controller]=values
      if(controller==='death'&&duration>0)
        input.phase=Math.fround(seconds*Math.fround((frames-1)/duration))
    }
    for(const s of slot===undefined?job.route:route(job,slot)){
      const point=take(t,'point',id,s,key,serial)
      finite(point)
      describe(input,s)
      if(s===slot)input.xyz=point.slice(0,3)
    }
  }
  function projectile(t,key,shot){
    const {serial,slot}=shot
    if(stage()==='absent'){
      take(t,'absent',id,serial,key)
      shot[key]=null
    }else{
      const [entity,...values]=take(t,key,id,serial)
      assert.match(entity,/^\d+$/)
      finite(values)
      if(key==='birth')shot.projectile=entity
      else assert.equal(entity,shot.projectile)
      shot[key]=values
    }
    describe(shot,slot)
  }
  function sample(t){
    const serial=reads.length+1
    const [method,kind,selector,number,draw,...xyz]=take(t,'read',id,serial)
    assert(['position','xyz'].includes(method))
    assert.equal(+draw,draws.length)
    finite(xyz)
    const n=kind==='string'?job.labels.indexOf(selector):kind==='number'?+selector:-1
    const slot=Number.isInteger(n)&&n>=0&&n<job.labels.length?n:null
    assert.equal(number,String(slot??'-'))
    const read={tick:t,stage:'read',serial,method,kind,selector,slot,draw:+draw,observed:xyz}
    describe(read,slot??undefined)
    frame(t,'read',serial,read,slot??0)
    read.linked=slot!==null&&same(read.xyz,xyz)
    reads.push(read)
  }
  function launch(t){
    const serial=shots.length+1
    const [path,...args]=take(t,'launch',id,serial,reads.length,draws.length)
    assert.equal(path.toLowerCase(),job.projectile)
    finite(args)
    const read=reads.at(-1),slot=read?.slot??0
    const shot={tick:t,stage:'launch',serial,read:reads.length,draw:draws.length,slot,offset:args.slice(0,3),direction:args.slice(3)}
    describe(shot,slot)
    frame(t,'launch',serial,shot,slot)
    projectile(t,'birth',shot)
    const delta=serial===1?0:serial===8?-1:0.5
    const origin=shot.offset.map((v,j)=>Math.fround(+v + +shot.body[j]))
    shot.linked=!!(read?.linked&&read.tick===t&&read.method==='xyz'&&same(shot.xyz,read.observed)&&
      same(shot.offset,shot.xyz.map((v,j)=>Math.fround(Math.fround(+v-shot.body[j])+(j===1?delta:0))))&&
      same(origin,shot.birth?.slice(0,3)))
    shots.push(shot)
  }
  function area(t){
    const serial=areas.length+1
    const [kind,radius,strength,...center]=take(t,'area',id,serial,reads.length,draws.length)
    finite([radius,strength,...center])
    const read=kind==='TreeForce'?reads.at(-1):null
    const slot=read?.slot??0
    const impact={tick:t,stage:'area',serial,kind,radius:+radius,strength:+strength,center,draw:draws.length,read:read?.serial}
    describe(impact,read?slot:undefined)
    frame(t,'area',serial,impact,slot)
    if(read)Object.assign(impact,{slot,linked:read.linked&&read.method==='position'&&read.tick===t&&
      same(read.observed,center)&&same(impact.xyz,center)})
    areas.push(impact)
  }
  if(job.probe)for(const t of [5,6,55])frame(t,'poll',0,{tick:t,stage:'poll'})
  if(job.probe)frame(job.at,'before',0,{tick:job.at,stage:'before'})
  take(job.at,'kill',id,1,'Land')
  while(i<rows.length-1){
    const t=+rows[i].tick,key=stage()
    assert(t>=job.at&&(t<job.cap-1||key==='present')&&!present)
    if(key==='gone'||key==='present'){
      assert.equal(gone,null)
      if(key==='gone')gone=t
      else {assert.equal(t,job.cap-1);present=true}
      take(t,key,id)
      continue
    }
    assert(job.probe&&(!gone||key==='next'||key==='absent'))
    if(key==='pose'){
      assert.equal(t,job.at+polls.length)
      const input={tick:t,stage:'poll'}
      frame(t,'poll',0,input)
      polls.push(input)
    }else if(key==='draw'){
      const serial=draws.length+1
      const [low,high,value]=take(t,'draw',id,serial,reads.length)
      finite([value,...[low,high].filter(v=>v!=='-')])
      const d={tick:t,serial,read:reads.length,value}
      describe(d)
      draws.push(d)
    }else if(key==='stage'){
      const [callback,n,d]=take(t,'stage',id)
      assert(+n===reads.length&&+d===draws.length)
      stages.push({tick:t,callback})
    }else if(key==='read')sample(t)
    else if(key==='launch')launch(t)
    else if(key==='area')area(t)
    else{
      assert(key==='next'||key==='absent')
      const shot=shots.find(r=>r.birth&&r.next===undefined)
      assert(shot&&t===shot.tick+1)
      projectile(t,'next',shot)
    }
  }
  assert(gone||present,'missing removal or survival marker')
  if(job.probe)assert.equal(polls.length,(gone??job.cap-1)-job.at)
  for(const s of shots){
    assert(!s.birth||s.next!==undefined||s.tick>=job.cap-2)
    const read=reads[s.read-1]
    const run=draws.slice(s.draw-3,s.draw+2)
    if(read?.draw===s.draw-3&&run.length===5&&run.every(d=>d.read===s.read&&d.tick===s.tick))
      s.draws=run.map(d=>d.serial)
  }
  const facts={gone,bind,stages,readings:reads.length,draws:draws.length,shots,areas,
    phases:polls.map(p=>[p.tick,p.phase??null])}
  return {facts,owners:new Map([[id,unit]]),describe:i=>context[i]}
}

export function inspectPlume(job,left,right){
  const a=inspect(job,left)
  let candidate
  try {
    candidate=inspect(job,right).facts
  } catch(error) {
    if(!(error instanceof assert.AssertionError))throw error
    candidate=null
  }
  return {owners:a.owners,describe:a.describe,summary:{reference:a.facts,candidate}}
}

const launchOrder=[0,1,4,10,1,4,10,33],treeOrder=[4,1,10,7,3,6,12,12]
const plumes=f=>f?.shots.length===8&&f.shots.every((s,i)=>s.slot===launchOrder[i]&&
  s.tick===(i<4?65:i<7?83:90)&&s.linked&&s.next&&s.draws)
const impacts=f=>f?.areas.length===9&&f.areas.every((a,i)=>i===0?
  a.kind==='DeathExplosion'&&a.tick===86&&a.radius===9&&a.strength===8000:
  a.kind==='TreeForce'&&a.tick===(i<=4?89:90)&&a.radius===(i<=4?4:3)&&
    a.strength===1&&a.slot===treeOrder[i-1]&&a.linked)

export function activatePlume(job,events,add){
  const {reference:a,candidate:b}=events.plume
  if(a.gone||b?.gone)add(job.unit,'destruction','gone','land death and removal')
  if(!job.probe)return
  const emit=plumes(a)&&plumes(b),hit=impacts(a)&&impacts(b)
  for(const [key,scope] of [['launch','plume displacement and direction'],['birth','plume at creation'],
    ['next','plume at next poll'],['draw','visible draws in death window'],['area','explosion and TreeForce centers'],
    ['read','ordered plume and tree selector reads']]){
    const measured=key==='area'?hit:key==='read'?emit&&hit:emit
    const count=events.byStage[key]
    add(job.unit,key==='read'?'attachment':'death-effects',key,scope,count?.different||measured?count:null)
  }
}

export function plumeSummary(trials,pairs){
  const group=trials.filter(t=>t.job.kind==='plume')
  if(!group.length)return
  const probe=group.find(t=>t.job.probe)
  const pair=pairs.find(p=>p.probe===probe?.job.id)
  const {model,actions}=group[0].job
  const reads=group.flatMap(t=>[t.reads.reference,t.reads.candidate])
  const loads=path=>reads.filter(rows=>rows.some(r=>r.path===path&&+r.reads>0)).length
  const {reference:a,candidate:b}=probe?.events.plume??{}
  const neutral=!!pair?.sameLiveBehavior
  const active=neutral&&loads(model)===4&&loads(actions[0].path)===4
  return {neutral,model:loads(model),actions:actions.map(r=>[r.group,loads(r.path)]),
    launches:active&&plumes(a)&&plumes(b),impacts:active&&impacts(a)&&impacts(b),
    live:neutral&&group.every(t=>t.live),ordered:neutral&&group.every(t=>!t.events.different)}
}
