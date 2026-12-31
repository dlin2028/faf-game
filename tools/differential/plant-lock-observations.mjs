import assert from 'node:assert/strict'

export const lockFields={
  shooter:'entity unit x y z',attack:'entity target',bind:'entity weapon label bound',
  snapshot:'entity shooter weapon shot x y z w qx qy qz',clock:'entity time rate duration fraction',
  lock:'entity weapon shot target x y z',empty:'entity weapon shot',
  birth:'entity weapon shot projectile x y z w qx qy qz vx vy vz targetX targetY targetZ'
}
export const lockProbes=['bind','snapshot','clock','lock','birth','empty']
const setup=new Set(['spawn','build','guard','supply','walker','progress','obstacle','census','end'])
const stage=row=>row.marker.split('|',1)[0]
const id=value=>/^(0|[1-9]\d*)$/.test(value)&&Number.isSafeInteger(+value)
const same=(a,b)=>a.every((x,i)=>x===b[i])

function tuple(values,optional=false){
  if(optional&&values.every(v=>v==='-'))return null
  assert(values.every(v=>/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(v)&&Number.isFinite(+v)),'invalid or partial tuple')
  return values.map(Number)
}

// The supporting parent is observable but is never an eligible declaration.
function selection(target,xyz,snapshot,targets){
  if(!xyz)return 'missing'
  if(!xyz.some(Boolean))return 'zero'
  if(target!==snapshot.actor)return target==='-1'?'unconfirmed':'other'
  if(same(xyz,snapshot.body))return 'body'
  const matches=targets.filter(slot=>same(xyz,snapshot.points.get(slot)))
  return matches.length===1?matches[0]:matches.length?'ambiguous':'unmatched'
}

function inspect(job,rows,collect){
  const base=rows.filter(row=>setup.has(stage(row)))
  const {owners,summary}=collect(job,base)
  const actor=[...owners].find(([,owner])=>owner===job.unit)?.[0]
  const ready=base.find(row=>stage(row)==='progress'&&row.marker.endsWith('|false')&&+row.marker.split('|')[5]>=1)
  const complete=ready?+ready.tick:null
  const stats=summary.locks={complete,shooters:0,bound:0,polls:0,shots:0,births:0,empty:0,clocks:0,
    poll:{},launch:{},projectile:{},first:{},projectileChanges:0}
  const subjects=[],bound=new Set(),projectiles=new Set(),contexts=[]
  const controls=new Map(job.controls.map(c=>[c.slot,c]))
  function path(slot){
    if(typeof slot!=='number')return {}
    const route=[]
    for(let n=slot;n>=0;n=controls.get(n).parent)route.unshift(n)
    return {slot,path:route,selector:controls.get(slot).name}
  }
  let i=0,next=complete,issued=false
  function take(t,key,prefix=[],input={},slot){
    const row=rows[i]
    assert.equal(row?.tick,String(t),'missing '+key+' at '+t)
    const [kind,...values]=row.marker.split('|')
    assert.equal(kind,key)
    assert.equal(values.length,key==='point'?8:lockFields[key].split(' ').length,key)
    assert.deepEqual(values.slice(0,prefix.length),prefix.map(String),key+' owner or order')
    contexts[i++]={entity:values[0],input,...path(slot)}
    return values.slice(prefix.length)
  }
  function formation(t){
    for(const xyz of job.formation){
      const [shooter,unit,...pos]=take(t,'shooter')
      assert(id(shooter)&&!owners.has(shooter))
      assert.equal(unit,job.enemy)
      assert.deepEqual(tuple(pos),xyz)
      owners.set(shooter,unit)
      subjects.push(shooter)
      stats.shooters++
      if(job.probe){
        const [label,hook]=take(t,'bind',[shooter,job.weapon])
        assert(label===job.labelWeapon||label==='-'&&hook==='false')
        assert(hook==='true'||hook==='false')
        if(hook==='true')bound.add(shooter)
      }
      take(t,'attack',[shooter,actor])
    }
    stats.bound=bound.size
    issued=true
  }
  function snapshot(t,source,shot){
    const weapon=shot?job.weapon:0
    const input={actor,tick:t,source,weapon,shot,group:job.group}
    input.body=tuple(take(t,'snapshot',[actor,source,weapon,shot],input))
    input.clock=tuple(take(t,'clock',[actor],input),true)
    if(input.clock){
      assert(input.clock[2]>0)
      stats.clocks++
    }
    summary.bodies++
    const points=new Map()
    for(const {slot} of job.controls){
      const values=tuple(take(t,'point',[actor,slot],input,slot))
      points.set(slot,values.slice(0,3))
      summary.points++
    }
    return {...input,points}
  }
  function record(key,source,target,xyz,snap){
    const {tick,shot,clock}=snap
    const result=selection(target,xyz,snap,job.targets)
    stats[key][result]=(stats[key][result]??0)+1
    const input={tick,actor,source,weapon:job.weapon,shot,target,xyz,clock,result}
    stats.first[key+'/'+result]??=input
    Object.assign(contexts[i-1],{input},path(result))
  }
  function readTarget(t,shooter,snap){
    const [target,...pos]=take(t,'lock',[shooter,job.weapon,snap.shot])
    assert(target==='-1'||id(target))
    const xyz=tuple(pos,true)
    record(snap.shot?'launch':'poll',shooter,target,xyz,snap)
    return {target,xyz}
  }
  function launch(t){
    const source=rows[i].marker.split('|')[2]
    assert(job.probe&&issued&&bound.has(source)&&t<job.cap-1)
    const shot=++stats.shots
    const snap=snapshot(t,source,shot)
    const {target,xyz}=readTarget(t,source,snap)
    const prefix=[source,job.weapon,shot]
    if(stage(rows[i])==='empty'){
      take(t,'empty',prefix)
      stats.empty++
      return
    }
    const [projectile,...pose]=take(t,'birth',prefix)
    assert(id(projectile)&&!owners.has(projectile)&&!projectiles.has(projectile))
    projectiles.add(projectile)
    tuple(pose.slice(0,10))
    const goal=tuple(pose.slice(10),true)
    if(goal&&xyz&&!same(xyz,goal))stats.projectileChanges++
    record('projectile',source,target,goal,snap)
    stats.births++
  }
  while(i<rows.length){
    const row=rows[i],kind=stage(row),t=+row.tick
    if(kind==='snapshot'){
      launch(t)
      continue
    }
    assert(setup.has(kind),row.marker)
    contexts[i++]={entity:row.marker.split('|')[1]}
    if(kind!=='progress'||complete===null||t<complete)continue
    assert.equal(t,next++)
    if(!issued){
      if(stage(rows[i])==='obstacle'){
        assert.equal(rows[i].tick,row.tick)
        contexts[i]={entity:rows[i].marker.split('|')[1]}
        i++
      }
      formation(t)
    }
    if(job.probe){
      const snap=snapshot(t,0,0)
      for(const shooter of subjects)readTarget(t,shooter,snap)
      stats.polls++
    }
  }
  if(complete!==null)assert.equal(next,job.cap-1,'missing completed walker sample')
  return {owners,summary,contexts}
}

export function inspectLocks(job,left,right,collect){
  const a=inspect(job,left,collect),b=inspect(job,right,collect)
  const describe=i=>a.contexts[i]??b.contexts[i]
  return {owners:a.owners,describe,summary:{reference:a.summary,candidate:b.summary}}
}
