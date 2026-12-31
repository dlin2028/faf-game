import assert from 'node:assert/strict'

const vector = 'x y z forwardX forwardY forwardZ'
export const socketFields = {
  spawn:'entity unit army x y z',issue:'entity item',move:'entity x y z',
  clear:'entity',stop:'entity',ammo:'entity rounds',tactical:'entity target',
  event:'entity callback item',work:'entity progress installed',
  clock:'entity seconds rate duration fraction',aim:'entity heading pitch',
  pose:'entity x y z w qx qy qz',point:'entity slot '+vector,
  bind:'entity weapon bones callable label',launch:'serial entity weapon type selector args target',
  muzzle:'serial x y z',unresolved:'serial',launchpoint:'serial slot '+vector,
  birth:'serial projectile x y z w qx qy qz vx vy vz','no-shot':'serial'
}
const shots = ['launch','muzzle','unresolved','launchpoint','birth','no-shot']
export const socketProbes = ['event','work','clock','aim','pose','point','bind',...shots]
const callbacks = ['OnWorkBegin','OnWorkFail','CreateEnhancement','ShowBone','HideBone']
const numeric = v=>{assert(v?.length && Number.isFinite(+v));return +v}
const optional = r=>r.every(v=>v==='-')?null:r.map(numeric)

function collect(job,rows) {
  const owners = new Map(), frames = new Map()
  const summary = {callbacks:[],shots:[],installed:null,removed:null,firstClock:null,lastClock:null,
    moving:false,points:0,launchPoints:0}
  let actor, target, index = 0, previous = 4
  function next() {
    const row = rows[index++]
    assert(row,'Missing socket event at row '+index)
    assert(Number.isSafeInteger(+row.tick) && +row.tick>=previous && +row.tick<job.cap)
    previous = +row.tick
    const [stage,...args] = row.marker.split('|')
    assert(stage==='end'||Object.hasOwn(socketFields,stage),stage)
    assert.equal(args.length,socketFields[stage]?.split(' ').length??0,row.marker)
    return {tick:+row.tick,stage,args}
  }
  function take(tick,stage,...expected) {
    const r = next()
    assert.equal(r.tick,tick,stage)
    assert.equal(r.stage,stage,tick+' '+stage)
    assert.deepEqual(r.args.slice(0,expected.length),expected.map(String))
    return r.args.slice(expected.length)
  }
  function place(tick,key,army,x,z) {
    const id = rows[index].marker.split('|')[1]
    assert.match(id,/^\d+$/)
    assert(!owners.has(id))
    take(tick,'spawn',id,key,army,x,16,z)
    owners.set(id,key)
    return id
  }
  for (const [key,x,z] of job.spawns) {
    const id=place(5,key,1,x,z)
    actor ??= id
  }
  if (job.probe && job.tactical) {
    const [bones,callable,label] = take(5,'bind',actor,4)
    assert(+bones>Math.max(...job.slots))
    assert(['true','false'].includes(callable))
    summary.binding = {callable:callable==='true',label,bones:+bones}
  }
  function asynchronous() {
    while (index<rows.length) {
      const row = rows[index], t = +row.tick
      if (row.marker.startsWith('event|')) {
        assert(job.probe)
        const [callback,item] = take(t,'event',actor)
        assert(callbacks.includes(callback))
        summary.callbacks.push([t,callback,item])
      } else if (row.marker.startsWith('launch|')) {
        assert(job.tactical && job.probe && target)
        const n = summary.shots.length+1
        const [type,selector,arity,aim] = take(t,'launch',n,actor,4)
        const shot = {tick:t,type,selector,arity:numeric(arity),target:aim,expected:target}
        if (rows[index].marker.startsWith('muzzle|')) shot.muzzle = take(t,'muzzle',n).map(numeric)
        else take(t,'unresolved',n)
        for (const slot of [0,1,7,12,22]) {
          const point = take(t,'launchpoint',n,slot).map(numeric)
          summary.launchPoints++
          if (slot===22) shot.slot22 = point
        }
        if (rows[index].marker.startsWith('birth|')) {
          const [id,...v] = take(t,'birth',n)
          shot.birth = {id,values:v.map(numeric)}
        } else take(t,'no-shot',n)
        summary.shots.push(shot)
      } else break
    }
  }
  let initial
  for (let t=5;t<job.cap-1;t++) {
    asynchronous()
    if (job.probe) {
      const [progress,installed] = take(t,'work',actor)
      assert(['true','false'].includes(installed))
      const clock = optional(take(t,'clock',actor)), aim = optional(take(t,'aim',actor))
      const pose = take(t,'pose',actor).map(numeric)
      initial ??= pose
      if (pose[0]!==initial[0] || pose[2]!==initial[2]) summary.moving=true
      if (installed==='true') summary.installed ??= t
      else if (summary.installed && t>job.orders.at(-1)[0]) summary.removed ??= t
      if (clock && clock[2]>0) {
        summary.firstClock ??= t
        summary.lastClock=t
      }
      frames.set(t,{progress:numeric(progress),installed:installed==='true',clock,aim,pose})
      for (const slot of job.slots) {
        take(t,'point',actor,slot).forEach(numeric)
        summary.points++
      }
    }
    for (const [tick,op,...params] of job.orders) if (t===tick) {
      if (op==='tactical') {
        target = place(t,'urb1301',2,175,96)
        take(t,'ammo',actor,1)
        take(t,'tactical',actor,target)
      } else take(t,op,actor,...params)
    }
  }
  asynchronous()
  take(job.cap-1,'end')
  assert.equal(index,rows.length)
  return {actor,owners,frames,summary}
}

export function inspectSockets(job,left,right) {
  const a=collect(job,left), b=collect(job,right)
  const describe=i=>{
    const {tick,marker} = left[i]??right[i]
    const [stage,owner,slot] = marker.split('|')
    const entity = shots.includes(stage)?a.actor:owner
    const input = {item:job.item,order:job.orders.findLast(([t])=>t<+tick)??null,
      reference:a.frames.get(+tick),candidate:b.frames.get(+tick)}
    if (stage==='point'||stage==='launchpoint') {
      input.parent = job.parents[job.slots.indexOf(+slot)]
      return {entity,slot:+slot,input}
    }
    return {entity,input}
  }
  return {owners:a.owners,describe,summary:{reference:a.summary,candidate:b.summary}}
}

export function activateSockets(job,events,add) {
  const {reference,candidate} = events.sockets, sides=[reference,candidate]
  for (const slot of job.slots)
    add(job.actor,'attachment','point',job.item+' path '+slot,events.points[job.actor+'/'+slot])
  const completed = s=>s.installed && s.removed &&
    [job.item,job.undo].every(k=>s.callbacks.some(([,name,v])=>name==='CreateEnhancement'&&v===k))
  if (sides.every(completed))
    add(job.actor,'enhancement','work',job.item+' installed and removed')
  if (sides.every(s=>s.moving && s.firstClock))
    add(job.actor,'movement','pose','movement with '+job.item)
  if (sides.every(s=>s.binding?.label==='TacMissile' && s.binding.callable &&
    s.shots.some(b=>b.target===b.expected && b.muzzle && b.birth)))
    add(job.actor,'weapons','birth','tactical order with a measured projectile')
}
