import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

function inputs(file,digest) {
  const data=fs.readFileSync(new URL('data/'+file,import.meta.url))
  assert.equal(createHash('sha256').update(data).digest('hex'),digest,'Changed fixture '+file)
  const [header,...rows]=data.toString('utf8').trimEnd().split(/\r?\n/).map(x=>x.split('\t'))
  return rows.map(row=>{
    assert.equal(row.length,header.length)
    return Object.fromEntries(header.map((k,i)=>[k,row[i]]))
  })
}
export const points=inputs('test-points.tsv','9ed71a831e56e499d436c3724c05cb5698140ca17c1a3414dcef3418baf90b2d')
const samples=inputs('observations.tsv','ed4dc3d2921ce44f4b1d666e6361a6c1c18ac8f111c3a1b7f92f0074149011a0')
const controls=inputs('motion-controls.tsv','cc0371d63a2ed667721197085be42016bd46af6bdd6dba54bcb3ce00fa6090e0')
const float=Math.fround
export function rotate(v,[w,x,y,z]){
  const twice=(a,b)=>float(a*float(2*b))
  const dot=(a,b,c)=>float(float(float(a*v[0])+float(b*v[1]))+float(c*v[2]))
  const cross=(a,b,c,sign)=>float(twice(a,b)+sign*twice(c,w))
  const diag=(a,b)=>float(1-float(twice(a,a)+twice(b,b)))
  return [
    dot(diag(z,y),cross(x,y,z,-1),cross(x,z,y,1)),
    dot(cross(x,y,z,1),diag(z,x),cross(y,z,x,-1)),
    dot(cross(x,z,y,-1),cross(y,z,x,1),diag(y,x))
  ]
}
export function compose([w,x,y,z],[a,b,c,d]){
  const row=(p,q,r,s)=>float(float(float(float(p)+float(q))+float(r))+float(s))
  return [row(w*a,-x*b,-y*c,-z*d),row(z*c,w*b,x*a,-y*d),
          row(x*d,w*c,y*a,-z*b),row(y*b,w*d,z*a,-x*c)]
}
const names=(b,start,count,end)=>{
 let pos=start
 return Array.from({length:count},()=>{const lim=b.indexOf(0,pos);assert(lim>=pos&&lim<end);const n=b.toString('ascii',pos,lim);pos=lim+1;return n})
}
function model(b) {
 assert.equal(b.toString('ascii',0,4),'MODL')
 assert.equal(b.readUInt32LE(4),5)
 const a=b.readInt32LE(8),n=b.readInt32LE(44)
 assert(a>=64 && a+108*n<=b.length)
 return names(b,64,n,a).map((name,i)=>{
  const ofs=a+i*108, parent=b.readInt32LE(ofs+96)
  assert(parent>=-1 && parent<i)
  return {i,name,parent,rest:Array.from({length:7},(_,k)=>b.readFloatLE(ofs+64+4*k))}
 })
}
function clip(b) {
 const frames=b.readUInt32LE(8),seconds=b.readFloatLE(12),n=b.readUInt32LE(16),a=b.readUInt32LE(28)
 assert.equal(b.toString('ascii',0,4),'ANIM')
 assert.equal(b.readUInt32LE(4),5)
 assert(a+28+frames*(8+n*28)<=b.length)
 const tracks=names(b,b.readUInt32LE(20),n,a)
 assert.equal(new Set(tracks).size,n,'Ambiguous clip channels')
 const key=(i,j)=>Array.from({length:7},(_,k)=>b.readFloatLE(a+36+28*i+(8+28*n)*j+4*k))
 return {frames,seconds,tracks,key}
}

const chain=(m,i)=>{
 const up=[]
 while(i>=0){up.unshift(i);i=m[i].parent}
 return up
}
function inv(a){const q=[a[3],-a[4],-a[5],-a[6]];return [...rotate(a.slice(0,3).map(x=>-x),q),...q]}
export function join(a,b){
 const d=rotate(a.slice(0,3),b.slice(3))
 return [...d.map((x,i)=>float(x+b[i])),...compose(a.slice(3),b.slice(3))]
}
export function interpolate(c,k,t){
 const j=Math.floor(t),p=float(t-j),r=float(1-p),a=c.key(k,j),b=c.key(k,(j+1)%c.frames)
 if (p<float(.001))return a
 if (r<float(.001))return b
 const xyz=a.slice(0,3).map((x,i)=>float(x+float(float(b[i]-x)*p)))
 const qa=a.slice(3),qb=b.slice(3)
 if(qa.every((x,i)=>Math.abs(float(qb[i]-x))<=float(1e-6)))return [...xyz,...qa]
 const dot=qa.map((x,i)=>float(x*qb[i])).reduce((l,h)=>float(l+h))
 const q=qa.map((x,i)=>float(float(x*r)+float(p*(dot<0?-qb[i]:qb[i]))))
 const factor=float(1/float(Math.sqrt(q.map(x=>float(x*x)).reduce((l,h)=>float(l+h)))))
 return [...xyz,...q.map(x=>float(x*factor))]
}

function hex(values) {
  const word = Buffer.alloc(4)
  return values.map(value => {
    word.writeFloatBE(value)
    return word.toString('hex')
  }).join(' ')
}

function resetAim(local,pitch) {
  const half = float(-pitch/2)
  const q = [float(Math.cos(half)),float(Math.sin(half)),0,0]
  return [...local.slice(0,3),...compose(q,local.slice(3))]
}

export function verifyMotion(point,mesh,walk) {
  const m = model(mesh), c = clip(walk)
  const {unit} = point
  assert.equal(m[+point.slot]?.name,point.selector)
  assert.equal(c.frames,+point.frames)
  assert.equal(c.seconds,+point.duration)
  const route = chain(m,+point.slot)
  const scale = a => a.map((v,j) => j<3 ? float(v*point.scale) : v)
  const records = controls.filter(r => r.unit === unit)
  const timeline = samples.filter(r => r.unit === unit)
  assert.equal(timeline.length,52)
  assert.equal(records.length,route.length*timeline.length)
  let active = 0, aimed = 0, next = 0
  for (const [index,row] of timeline.entries()) {
    const tick = index+9
    assert.equal(+row.script_tick,tick)
    const phase = row.walk_seconds === '-' ? null : float(float((c.frames-1)/c.seconds)*Number(row.walk_seconds))
    if (phase !== null) {
      assert.ok(phase >= 0 && phase < c.frames && !Number.isInteger(phase))
      active++
    }
    let world = ['x','y','z','qw','qx','qy','qz'].map(k => Number(row['body_'+k]))
    for (const i of route) {
      const expected = records[next++]
      const {rest,parent,name} = m[i]
      const track = c.tracks.indexOf(name)
      const label = unit+' at tick '+tick+' slot '+i
      assert.deepEqual([+expected.script_tick,+expected.slot,+expected.parent],[tick,i,parent],label)
      let local = scale(rest)
      if (phase !== null && track >= 0) {
        const delta = join(interpolate(c,track,phase),inv(rest))
        local = join(scale(delta),local)
      }
      assert.equal(hex(local),expected.computed_before_aim,label+' before aim')
      if (expected.pitch_rad !== '-') {
        local = resetAim(local,+expected.pitch_rad)
        aimed++
      }
      const post = expected.computed_after_aim
      assert.equal(hex(local),post === '=' ? expected.computed_before_aim : post,label+' after aim')
      world = join(local,world)
      assert.equal(hex(world.slice(3)),expected.computed_world_wxyz,label+' modeled rotation')
      assert.equal(hex(world.slice(0,3)),expected.observed_xyz,label+' observed position')
      assert.equal(hex(rotate([0,0,1],world.slice(3))),expected.observed_forward,label+' observed forward')
    }
    assert.deepEqual(world.slice(0,3),[+row.point_x,+row.point_y,+row.point_z])
  }
  return {active,aimed,rows:next}
}
export { model, clip, chain, inv }
