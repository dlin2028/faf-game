import assert from 'node:assert/strict'

export const hqFields={
  hstate:'entity socket rotator1 rotator2 rotator3 slider depth commands',
  hclock:'entity status seconds duration phase rate',hgoal:'entity x y z',
  hcall:'entity method argument draws',hlink:'entity operation selector target anchor draws',
  hat:'entity operation type selector x y z qw qx qy qz px py pz fx fy fz draws',
  hread:'entity selector x y z draws',hexit:'entity spin x y z draws',hrandom:'draw low high result'
}
const natural=new Set(['hcall','hlink','hat','hread','hexit','hrandom'])
const finite=s=>s!==undefined&&s.trim()!==''&&Number.isFinite(+s)
const triple=values=>assert(values.length===3&&(values.every(finite)||values.every(s=>s==='-')))

// Remove only optional calls. The industry parser still requires all polling rows in order.
export function hqTrace(job,rows){
  const common=[],calls={}
  let draws=0
  for(const row of rows){
    const [stage,...v]=row.marker.split('|')
    if(!natural.has(stage)){common.push(row);continue}
    assert(job.probe&&+row.tick>=5&&+row.tick<job.cap-1)
    assert.equal(v.length,hqFields[stage].split(' ').length)
    if(stage==='hrandom'){
      assert.equal(+v[0],++draws)
      assert(finite(v[3]))
      continue
    }
    assert.equal(+v.pop(),draws)
    assert(/^\d+$/.test(v[0]))
    const key=stage+'/'+(stage==='hexit'?'exit':v[1])
    calls[key]=(calls[key]??0)+1
    if(stage==='hat'){
      assert(v.slice(4,11).every(finite))
      triple(v.slice(11,14))
      triple(v.slice(14,17))
    }else if(stage==='hread')triple(v.slice(2))
    else if(stage==='hexit')assert(v.slice(1).every(finite))
  }
  return {common,summary:{draws,calls}}
}

export function hqWatch(t,entity,site,take){
  const state=take(t,'hstate',entity)
  assert(state.slice(0,4).every(v=>finite(v)||['-','unavailable'].includes(v)))
  assert(['present','gone','absent'].includes(state[4]))
  const queue=state[6]==='-'?[]:state[6].split(',')
  assert.equal(String(queue.length),state[5])
  assert(queue.every(finite))
  const [status,...clock]=take(t,'hclock',entity)
  if(status==='ready')assert(clock.every(finite))
  else assert(['absent','unavailable'].includes(status)&&clock.every(v=>v==='-1'))
  if(site){
    assert(take(t,'socket',entity,site.socket,'Attachpoint').every(finite))
    if(t>10)triple(take(t,'hgoal',entity))
  }
}

export function hqOutcome(result,frames){
  const {entity,first,complete}=result
  const owner=t=>frames[t].get(entity),product=t=>frames[t].get(first)
  const serial=product(result.firstWork??5)?.serial
  let stable=result.products.length===1,started=false,restarted=false
  let firstFree=null,firstGrowth=null,regrowth=null,focusReleased=null
  for(let t=5;t<frames.length;t++){
    const f=owner(t),p=product(t)
    if(!f||f.serial!==owner(5).serial)stable=false
    if(!first||t<result.firstWork)continue
    if(!p||p.serial!==serial){stable=false;continue}
    if(complete&&t>=complete){
      if(f?.focus==='-1')focusReleased??=t
      if(p.parent===first||p.parent==='-1')firstFree??=t
    }
    if(!f||f.paused||p.parent!==entity||f.focus!==first||!p.building)continue
    if(t<=20&&p.fraction>(product(t-1)?.fraction??0)){started=true;firstGrowth??=t}
    if(t>35&&p.fraction>product(35)?.fraction){restarted=true;regrowth??=t}
  }
  const interrupted=!!(result.interrupted&&result.finished&&started&&restarted&&stable&&focusReleased&&firstFree)
  return {...result,serial,stable,firstGrowth,regrowth,firstFree,focusReleased,interrupted}
}
