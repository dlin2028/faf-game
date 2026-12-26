import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { models } from '../generators/models.mjs'

const reference = process.env.FAF_REFERENCE || fileURLToPath(new URL('../spec/reference/',import.meta.url))
const f = Math.fround
const mul = (x,y)=>f(x*y)
const add = (x,y)=>f(x+y)
const sub = (x,y)=>f(x-y)
const sq = x=>mul(x,x)
const root = x=>f(Math.sqrt(x))
const scale = (v,k)=>v.map(x=>mul(x,k))
const plus = (v,t)=>v.map((x,i)=>add(x,t[i]))
const minus = (v,t)=>v.map((x,i)=>sub(x,t[i]))
const length = ([x,y,z])=>root(add(add(sq(x),sq(y)),sq(z)))
const normalize = v=>scale(v,f(1/length(v)))
const yaw = h=>[f(Math.cos(h/2)),0,f(Math.sin(h/2)),0]
const tilt = p=>[f(Math.cos(p/2)),f(Math.sin(-p/2)),0,0]
const stepSize = f(.1), gravity = f(4.9), speed = 35

function rotate([x,y,z],[w,i,j,k]) {
  const xx=2*sq(i), yy=2*sq(j), zz=2*sq(k)
  const xy=2*mul(i,j), xz=2*mul(i,k), yz=2*mul(j,k)
  const xw=2*mul(w,i), yw=2*mul(w,j), zw=2*mul(w,k)
  const row = (u,v,h)=>add(add(mul(x,u),mul(y,v)),mul(z,h))
  return [
    row(sub(1,add(zz,yy)),sub(xy,zw),add(xz,yw)),
    row(add(xy,zw),sub(1,add(zz,xx)),sub(yz,xw)),
    row(sub(xz,yw),add(yz,xw),sub(1,add(yy,xx)))
  ]
}

// CAimManipulator chooses a low ballistic arc from the current muzzle.
// Its pitch constraint uses COORDS_Pitch, including at rest.
function trajectory([x,y,z]) {
  const distance=root(add(sq(x),sq(z)))
  const drop=f(mul(sq(distance),gravity)/(sq(speed)*2))
  const discriminant=sub(sq(distance),4*mul(add(drop,y),drop))
  assert.ok(discriminant>=0 && drop>0)
  const pitch=f(Math.atan(f(sub(distance,root(discriminant))/(2*drop))))
  const k=f(f(Math.cos(pitch))/distance)
  return [mul(x,k),f(Math.sin(pitch)),mul(z,k)]
}

function elevation(v) {
  const y=f(v[1]/length(v))
  const a=add(mul(y,f(-.018729299)),f(.074261002))
  const b=sub(mul(a,y),f(.21211439))
  return sub(f(Math.PI/2),mul(root(sub(1,y)),add(mul(y,b),f(1.5707288))))
}

// UnitWeapon supplies the firing direction independently of the visible
// tilt. The forward, right and up vectors here have positive matrix trace.
function launchOrientation(v) {
  const [x,y,z]=normalize(normalize(v))
  const [a,b,c]=normalize([z,0,-x])
  const u=mul(y,c), s=sub(mul(z,a),mul(x,c)), t=-mul(y,a)
  const trace=add(add(a,s),z)
  assert.ok(trace>0)
  const r=root(add(trace,1)), k=f(.5/r)
  return [r/2,mul(sub(t,y),k),mul(sub(x,c),k),mul(sub(b,u),k)]
}

const inverse = ([w,x,y,z])=>[w,-x,-y,-z]

function observe(links,seat,bearing,source,goal,updates,follow=null,initialSpeed=1) {
  const [base,brace,drop,tube]=links
  const anchor=plus(plus(source,seat),base)
  const targetRoot=plus(goal.slice(0,3),rotate(seat,goal.slice(3)))
  const target=plus(targetRoot,rotate(base,goal.slice(3)))
  const limit=f(Math.PI/20)
  let h=0, p=elevation([0,0,1])
  function heading() {
    const [w,,y]=yaw(h)
    return [w,mul(bearing[1],w),y,mul(bearing[1],y)]
  }
  function nozzle() {
    const q=heading(), [w,x,y,z]=q, [a,b]=tilt(p)
    const axis=[
      sub(mul(a,w),mul(b,x)), add(mul(a,x),mul(b,w)),
      add(mul(b,z),mul(a,y)), sub(mul(a,z),mul(b,y))
    ]
    const shoulder=plus(anchor,rotate(brace,q))
    const hinge=plus(shoulder,rotate(drop,q))
    return plus(hinge,rotate(tube,axis))
  }
  let origin=nozzle(), ray
  for (let i=0;i<updates;i++) {
    const contact=follow && i>=follow.update ? follow.position : target
    ray=trajectory(minus(contact,origin))
    const [x,,z]=rotate(ray,inverse(bearing))
    const slew=sub(f(Math.atan2(x,z)),h)
    h=add(h,Math.min(limit,Math.max(-limit,slew)))
    p=elevation(rotate(ray,inverse(heading())))
    origin=nozzle()
  }
  const orientation=launchOrientation(ray)
  const initial=scale(rotate([0,0,1],orientation),initialSpeed)
  let velocity=scale(normalize(initial),speed)
  const observations=[]
  for (let i=0;i<2;i++) {
    const next=plus(velocity,[0,mul(-gravity,stepSize),0])
    origin=plus(origin,scale(plus(velocity,next),stepSize/2))
    observations.push([...origin,...orientation])
    velocity=next
  }
  return observations
}

function extract() {
  for (const [path,model] of models(reference)) {
    if (path!=='/units/uel0001/uel0001_lod0.scm') continue
    const first=model.readUInt32LE(8), vertices=model.readUInt32LE(16)
    const names=[], parents=[], local=[], orientations=[], skins=new Set()
    for (let i=0;i<model.readUInt32LE(24);i++) skins.add(model[vertices+68*i+64])
    for (let i=0;i<model.readUInt32LE(44);i++) {
      const start=first+108*i
      const name=model.readUInt32LE(start+92)
      names.push(model.toString('ascii',name,model.indexOf(0,name)))
      const value=k=>model.readFloatLE(start+64+4*k)
      const rotation=[3,4,5,6].map(value)
      if (i===1) {
        assert.deepEqual([rotation[0],...rotation.slice(2)],[1,0,0])
        assert.ok(Math.abs(rotation[1])<1e-6)
      } else assert.deepEqual(rotation,[1,0,0,0])
      orientations.push(rotation)
      local.push(scale([0,1,2].map(value),f(.105)))
      const parent=model.readInt32LE(start+96)
      assert.ok(i>0 ? parent>=0 && parent<i : parent===-1)
      parents.push(parent)
    }
    function chain(name) {
      const path=[]
      for(let i=names.indexOf(name);i>0;i=parents[i])path.unshift(i)
      return path
    }
    return {names,local,skins,chain,bearing:orientations[1]}
  }
  assert.fail('Missing UEF bracket')
}

function frames(name) {
  const path=join(reference,'fixtures',name,'frames.tsv')
  return readFileSync(path,'utf8').trimEnd().split(/\r?\n/).slice(1).map(line=>{
    const [id,arm,tick,phase,entity,...fields]=line.split('\t')
    return {id,arm,tick:+tick,phase,entity,pose:fields.slice(0,7).map(n=>f(+n))}
  })
}

const {names,local,skins,chain,bearing}=extract()
test('all six selectable UEF targets move with the corresponding body parts',()=>{
  const slots=['Torso','Right_Leg_B01','Left_Leg_B01','Head','Left_Arm_B01','Right_Arm_B01']
  assert.deepEqual(names.slice(1,7),slots)
  const observed=readFileSync(join(reference,'fixtures/T14/targets.tsv'),'utf8')
    .trimEnd().split(/\r?\n/).slice(1).map(row=>row.split('\t'))
    .filter(row=>row[1]==='uel0001' && row[2]==='target')
  assert.equal(observed.length,slots.length)
  for (const [,,,,name,index] of observed) assert.equal(names[+index],name)
  for (const name of slots) assert.ok(skins.has(names.indexOf(name)),name+' needs bound geometry')
  assert.ok(chain('Right_Arm_Muzzle').includes(names.indexOf('Right_Arm_B01')))
  assert.ok(chain('Left_Arm_Muzzle').includes(names.indexOf('Left_Arm_B01')))
  for (const side of ['Left','Right']) {
    const arm=local[names.indexOf(side+'_Arm_B01')]
    const hip=local[names.indexOf(side+'_Leg_B01')]
    assert.ok(arm[0]*hip[0]>0)
  }
})

test('UEF stationary low arc matches both observed flight steps at four target placements',()=>{
  const links=chain('Right_Arm_Muzzle').map(i=>local[i])
  const all=[...frames('T11'),...frames('T12')]
  for (const id of ['attack1','near1','short1','oblique1']) {
    const cases=all.filter(r=>r.id===id && r.arm==='reference')
    for (const i of [1,2]) {
      const [shooter,target]=cases.filter(r=>r.phase==='shot'+i)
      const projectile=cases.filter(r=>r.entity==='1000000'+i)
      const controls=all.filter(r=>r.id===id && r.arm==='replacement' && r.entity==='1000000'+i)
      assert.deepEqual(projectile.map(r=>r.phase),['first','second'])
      assert.equal(projectile[0].tick,shooter.tick)
      assert.equal(projectile[1].tick,shooter.tick+1)
      assert.deepEqual(shooter.pose.slice(3),[1,0,0,0])
      // T11/T12 measure the attack after an idle period. The pilot's first
      // tracking update produces the sample at 33 if it can fire immediately.
      const predicted=observe(links,local[0],bearing,shooter.pose.slice(0,3),target.pose,shooter.tick-32)
      assert.deepEqual(predicted,projectile.map(r=>r.pose),id+' shot '+i)
      assert.equal(controls.length,2)
      assert.notDeepEqual(predicted,controls.map(r=>r.pose))
    }
  }
})

test('one UEF bracket matches eight stationary launches at each T13 placement',()=>{
  const source=[128,16,120]
  const positions={
    attack1:[128,16,136], near1:[128,16,135.5], short1:[128,16,132],
    oblique1:[134,16,134], west1:[120,16,132], east1:[137.5,16,129.5]
  }
  const links=chain('Right_Arm_Muzzle').map(i=>local[i])
  const rows=readFileSync(join(reference,'fixtures/T13/flights.tsv'),'utf8')
    .trimEnd().split(/\r?\n/).slice(1).map(row=>row.split('\t'))
  assert.equal(rows.length,96)
  assert.deepEqual(chain('Head'),[1,4])
  assert.deepEqual(chain('Right_Leg_B01'),[2])
  // Projectile scales the forward vector before UnitWeapon normalizes
  // it again. This common starting scale agrees with all measured flights.
  // The measurements do not uniquely determine its value.
  const initialSpeed=17
  for (const [id,position] of Object.entries(positions)) {
    const facing=[0,0,1,0]
    const rootPosition=plus(position,rotate(local[0],facing))
    const torso=plus(rootPosition,rotate(links[0],facing))
    const head=plus(torso,rotate(local[4],[0,0,1,-bearing[1]]))
    const hip=plus(rootPosition,rotate(local[2],facing))
    // The later flight directions are consistent with a contact change
    // on update 24 in this fixed-seed trial. Runtime selection stays native.
    const follow={update:23,position:position[0]===source[0]?hip:head}
    const cases=rows.filter(row=>row[0]===id)
    assert.equal(cases.length,16)
    for (let i=0;i<cases.length;i+=2) {
      const shot=i/2+1, tick=+cases[i][1]
      assert.ok(tick>=33 && tick<110)
      const predicted=observe(links,local[0],bearing,source,[...position,...facing],tick-32,follow,initialSpeed)
      for (const frame of [0,1]) {
        const row=cases[i+frame]
        assert.deepEqual(row.slice(1,4).map(Number),[tick+frame,shot,frame])
        assert.deepEqual(predicted[frame],row.slice(4).map(x=>f(+x)),id+' shot '+shot+' frame '+frame)
      }
    }
  }
})

function flightGap(first,q,contact) {
  const initial=scale(rotate([0,0,1],q),17)
  const v=scale(normalize(initial),speed)
  const next=plus(v,[0,mul(-gravity,stepSize),0])
  const launch=minus(first,scale(plus(v,next),stepSize/2))
  const [x,y,z]=minus(contact,launch)
  const dt=(x*v[0]+z*v[2])/(v[0]*v[0]+v[2]*v[2])
  return [Math.hypot(v[0]*dt-x,v[2]*dt-z),Math.abs(v[1]*dt-.5*gravity*dt*dt-y)]
}

test('stationary target contacts agree with the measured T17 and T19 displacements',()=>{
  const facing=[0,0,1,0]
  const hits=new Set()
  for (const plate of ['T17','T19']) {
    const table=name=>readFileSync(join(reference,'fixtures',plate,name+'.tsv'),'utf8')
      .trimEnd().split(/\r?\n/).slice(1).map(line=>line.split('\t'))
    const rows=table('flights').filter(row=>row[1]==='reference' && row[4]==='0')
    const targets=table('targets')
    assert.equal(targets.length,plate==='T17'?12:4)
    for (const [id,x,z] of targets) {
      const rootPosition=plus([+x,16,+z],rotate(local[0],facing))
      const center=plus(rootPosition,rotate(local[1],facing))
      const contacts=[
        center,plus(rootPosition,rotate(local[2],facing)),
        plus(rootPosition,rotate(local[3],facing)),
        plus(center,rotate(local[4],[0,0,1,-bearing[1]]))
      ]
      const launches=rows.filter(row=>row[0]===id)
      const latest=launches.at(-1).slice(5).map(x=>f(+x))
      assert.equal(latest.length,7)
      assert.deepEqual(launches.at(-2).slice(5).map(x=>f(+x)),latest)
      const contact=contacts.findIndex(point=>{
        const [lateral,vertical]=flightGap(latest.slice(0,3),latest.slice(3),point)
        return lateral<=2**-17 && vertical<=2**-16
      })
      assert.ok(contact>=0,plate+' '+id)
      hits.add(contact)
    }
  }
  assert.deepEqual(hits,new Set([1,2,3]))
})
