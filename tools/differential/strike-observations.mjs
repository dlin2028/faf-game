import assert from 'node:assert/strict'

export const strikeFields={
  rack:'entity weapon label available',
  release:'outer entity weapon kind selector target x y z',
  source:'serial outer',closed:'outer entity weapon',
  flight:'entity layer x y z w qx qy qz vx vy vz',lost:'entity'
}

export function strikeReader(job,fire,{take,observe,group,integer,finite,bool}){
  const open=[],releases=[]
  const flight={samples:0,airborne:0,firstMoved:null,lost:null}
  const context=(a,index)=>({entity:a.entity,input:{order:job.ground.order,heading:job.actors[0].heading,weapon:index}})
  function motion(a,t,lost){
    if(lost){
      take(t,'lost',a.entity)
      flight.lost??=t
    }else{
      assert.equal(flight.lost,null,'lost aircraft reappeared')
      const [layer,...frame]=take(t,'flight',a.entity)
      assert(layer)
      finite(frame)
      const xyz=frame.slice(0,3).map(Number)
      flight.first??=xyz
      if(layer==='Air'){
        flight.airborne++
        if(xyz[0]!==flight.first[0]||xyz[2]!==flight.first[2])flight.firstMoved??=t
      }
      flight.samples++
    }
    observe(context(a,job.strike.index),group(a.events,'flight'))
  }
  function rack(a,m){
    const [label,available]=take(5,'rack',a.entity,m.index)
    assert(label.length||(m.label==='-'&&available==='false'),'empty live label on a named or releasing mount')
    bool(available)
    m.liveLabel=label
    m.outer=available==='true'
    observe(context(a,m.index),group(m,'rack'))
  }
  function release(t){
    const a=fire[0],serial=releases.length+1
    const [index,kind,value,target,...xyz]=take(t,'release',serial,a.entity)
    const m=a.mounts.find(r=>r.index===+index)
    assert(t>=job.ground.order&&m?.outer)
    if(target!=='-1')integer(target)
    if(!xyz.every(v=>v==='-'))finite(xyz)
    assert(['string','number','nil'].includes(kind)&&value.length)
    if(kind==='number')finite([value])
    const entry={tick:t,serial,index:+index,kind,value,target,xyz,children:[]}
    open.push(entry)
    releases.push(entry)
    observe({...context(a,m.index),selector:value},group(m,'release'))
  }
  function link(t,shot){
    const parent=open.at(-1)
    take(t,'source',shot.serial,parent?.serial??0)
    const {kind,selector,weapon}=shot.input
    const a=fire[0]
    const m=a.mounts.find(r=>r.index===weapon)
    shot.path=[...m.selectors.find(s=>s.kind===kind&&s.selector===selector).route]
    shot.points={rows:0,different:0,first:null,missing:0}
    shot.poses={rows:0,different:0,first:null}
    shot.outer=parent?.serial??0
    if(parent){
      assert.equal(parent.index,weapon)
      parent.children.push(shot.serial)
    }
    observe({...context(a,weapon),selector},group(m,'source'))
  }
  function close(t){
    const parent=open.pop(),a=fire[0]
    assert(parent)
    take(t,'closed',parent.serial,a.entity,parent.index)
    observe(context(a,parent.index),group(a.events,'closed'))
  }
  function finish(shots){
    assert.equal(open.length,0,'missing release return')
    const a=fire[0]
    function selected({index,label}){
      const m=a.mounts.find(r=>r.index===index)
      const observed=m?.liveLabel===label
      const launched=shots.filter(s=>s.input.weapon===index)
      const resolved=launched.filter(s=>observed&&s.path.length&&s.muzzle&&s.projectile&&
        m.selectors.some(v=>v.kind===s.input.kind&&v.selector===s.selector&&
          new Set(v.aliases.map(x=>x.rack)).size===1))
      const intended=resolved.filter(s=>{
        const p=releases[s.outer-1]
        return s.input.target===a.target||(s.input.target==='-1'&&p?.target===a.target&&
          p.kind===s.input.kind&&p.value===String(s.selector))
      })
      const ambiguous=resolved.filter(s=>m.selectors.find(v=>v.kind===s.input.kind&&
        v.selector===s.selector).aliases.length>1)
      return {index,observed,label:m?.liveLabel??null,calls:launched.length,
        births:launched.filter(s=>s.projectile).length,proved:resolved.length,
        intended:intended.map(s=>s.serial),outlets:[...new Set(intended.map(s=>s.selector))],
        ambiguous:ambiguous.map(s=>s.serial)}
    }
    const weapons=(job.strike.weapons??[job.strike]).map(selected)
    const total=key=>weapons.reduce((v,r)=>v+r[key],0)
    return {flight,releases,weapons,observed:weapons.every(m=>m.observed),
      label:weapons[0].label,calls:total('calls'),births:total('births'),proved:total('proved'),
      intended:weapons.flatMap(m=>m.intended).sort((a,b)=>a-b),
      outlets:weapons.flatMap(m=>m.outlets),other:shots.length-total('calls')}
  }
  return {motion,rack,release,close,link,finish}
}
