import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { models } from '../generators/models.mjs'
import { requiredContent } from '../tools/runtime.mjs'
import { controls } from '../spec/reference/fixtures/T82/frame.mjs'

const reference = process.env.FAF_REFERENCE || fileURLToPath(new URL('../spec/reference/',import.meta.url))
const read = file => readFileSync(join(reference,file+'.tsv'),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(line => line.split('\t'))
const markerRows = [...read('fixtures/D07/models-extra'),...read('fixtures/D07/move-extra')]
const markers = new Set(markerRows.map(([path]) => path))
const files = new Map([...read('model-limits'),...read('model-presence'),...markerRows,
  ...read('fixtures/T23/models-extra'),...read('fixtures/T40/models-extra'),...read('fixtures/T47/models-extra'),...read('animation-timing'),...read('animation-presence'),
  ...read('fixtures/T23/animation-timing')].map(([path,...rest]) => [path,rest]))
test('the package registers the complete model and animation inventory',()=>{
  const registered=[...requiredContent([]).values()].filter(r=>r.source==='models')
  assert.equal(registered.length,files.size)
  assert.deepEqual(new Set(registered.map(r=>r.path)),new Set([...files.keys()].map(p=>'content'+p)))
})

const selectors = ['T01','T02','T03','T04','T06','T14','T15','T16','T23','T26','T32'].flatMap(id => read('fixtures/'+id+'/model-queries'))
for(const source of ['T46/a30-','T46/a29-','T48/a11-','T50/c09-','T53/d09-','T56/e09-','T57/a30-','T57/a14-',
    'T63/a30-','T59/a29-','T59/a52-','T59/a07-','T59/a28-','T79/a29-']) selectors.push(...read('fixtures/'+source+'model-queries'))
for(const prefix of ['a09-','b09-']) selectors.push(...read('fixtures/T45/'+prefix+'model-queries'))
for(const prefix of ['a11-','b11-','c11-']) selectors.push(...read('fixtures/T42/'+prefix+'model-queries'))
for(const prefix of ['','a06-','a09-','a10-']) selectors.push(...read('fixtures/T41/'+prefix+'model-queries'))
for(const prefix of ['','a06-','a09-','a10-','a11-','a14-']) selectors.push(...read('fixtures/T35/'+prefix+'model-queries'))
const actors = new Map(read('fixtures/T06/actors').map(row => [row[4],row.at(-1)]))
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const close = (x,y) => Math.abs(x-y) < .00002*Math.max(1,Math.abs(y))
const triplet = (d,at) => [d.readFloatLE(at),d.readFloatLE(at+4),d.readFloatLE(at+8)]

function names(d,start,end,count) {
  const out = []
  for (let j=0;j<count;j++) {
    const next = d.indexOf(0,start)
    assert.ok(start<next && next<end)
    const name = d.toString('latin1',start,next)
    assert.match(name,/^[\x21-\x7e]+$/)
    out.push(name)
    start = next+1
  }
  assert.equal(new Set(out).size,count)
  return out
}

function launchPitch(path,i,parent) {
  const d=2**-24
  const q=Math.fround(Math.SQRT1_2)
  switch(path) {
    case '/units/uea0001/uea0001_lod0.scm':
      if (i===0) return [1-d,Math.fround(Math.SQRT2*d)]
      break
    case '/units/ueb0304/ueb0304_lod0.scm':
      if (i===0 || parent===0) return [q,i ? q : -q]
      break
    case '/units/xrb2308/xrb2308_lod0.scm':
      if (i===0 || parent===0) return [1-d,i ? -d : d]
      break
    case '/units/urb4201/urb4201_lod0.scm':
      if (i===1) return [1-d,d]
      break
    case '/units/xsb2301/xsb2301_lod0.scm':
      if (i===1) return [1-d,0]
      if (i===3 || i===4) return [1,i===3 ? -d : d]
  }
}

function undoRotation(v,rotation) {
  const [w,...u]=rotation.map(x=>x/Math.hypot(...rotation))
  const first=cross(u,v), second=cross(u,first)
  return v.map((x,i)=>x+2*(second[i]-w*first[i]))
}

function mesh(d,expected,path) {
  assert.equal(d.toString('ascii',0,4),'MODL')
  const [version,B,K,V,extra,N,I,M,info,items,T] = Array.from({length:11},(_,i)=>d.readUInt32LE(4+4*i))
  assert.equal(version,5)
  assert.equal(T,expected)
  assert.ok(K>0 && K<=T && K<=80 && N>=3 && N<65536 && M>0 && M%3===0)
  assert.ok(B>=64 && B%4===0 && V>=B+108*T && V%4===0 && I>=V+68*N && I%2===0)
  assert.equal(extra+info+items,0)
  assert.ok(d.length>=I+2*M)
  const tokens = names(d,64,B,T)
  const bones = []
  let pos = 64
  for (let i=0;i<T;i++) {
    const p = B+108*i
    const parent = d.readInt32LE(p+96)
    assert.ok(i ? parent>=0 && parent<i : parent===-1)
    assert.equal(d.readUInt32LE(p+92),pos)
    pos += tokens[i].length+1
    assert.equal(d.readFloatLE(p+60),1)
    const rotation = [d.readFloatLE(p+76),...triplet(d,p+80)]
    const cradle = tokens[0]==='UAA0310' && i===14
    const compound=path==='/units/uaa0310/uaa0310_lod0.scm' && [13,15].includes(i)
    const launch=launchPitch(path,i,parent)
    if (launch) {
      assert.deepEqual(rotation,[...launch,0,0])
    } else if (cradle) {
      assert.equal(tokens[i],'Attachpoint02')
      assert.ok(Math.abs(Math.hypot(...rotation)-1)<2e-7)
      assert.ok(Math.hypot(...rotation.slice(2))<1e-14)
    } else if (tokens[0]==='UAA0310' && i===4) {
      assert.equal(rotation[0],1-2**-24)
      assert.ok(Math.abs(rotation[1])<1e-6)
    } else if (compound) {
      assert.equal(parent,4)
      assert.equal(tokens[i],i===13?'Center_Muzzle':'Attachpoint01')
      assert.ok(Math.abs(Math.hypot(...rotation)-1)<2e-7)
    } else if (tokens[0]==='UAA0310' && i===13) {
      assert.equal(tokens[i],'Center_Muzzle')
      assert.equal(rotation[0],Math.fround(Math.SQRT1_2))
      assert.equal(rotation[1],rotation[0])
    } else if (tokens.length===1 && tokens[i]==='UAC1901') {
      assert.equal(rotation[0],Math.fround(Math.SQRT1_2))
      assert.equal(rotation[1],-rotation[0])
    } else {
      const civic = tokens.length===1 && /^U[AER]C1401$/.test(tokens[i])
      assert.equal(rotation[0],civic?1-2**-24:1)
      assert.ok(Math.abs(rotation[1])<1e-6)
    }
    if (!cradle && !compound) assert.deepEqual(rotation.slice(2),[0,0])
    const local = triplet(d,p+64)
    const tilt = bones[parent]?.pitch ?? 0
    const pitch = tilt+2*Math.atan2(rotation[1],rotation[0])
    const turn = ([x,y,z],r)=>[x,y*Math.cos(r)-z*Math.sin(r),y*Math.sin(r)+z*Math.cos(r)]
    const world = turn(local,tilt).map((c,k)=>c+(bones[parent]?.world[k]??0))
    const inverse = point=>compound ? undoRotation(turn(point,-tilt),rotation) : turn(point,-pitch)
    const shift = inverse(world)
    for (let axis=0;axis<3;axis++) {
      const vector = inverse([0,1,2].map(k=>+(axis===k)))
      const actual = triplet(d,p+axis*16)
      if(compound)assert.ok(actual.every((v,k)=>Math.abs(v-vector[k])<1e-7))
      else assert.deepEqual(actual,vector.map(v=>Math.fround(v)||0))
      assert.equal(d.readFloatLE(p+axis*16+12),0)
    }
    assert.ok(triplet(d,p+48).every((n,k)=>compound ? Math.abs(n+shift[k])<.00004 :
      pitch ? n===Math.fround(-shift[k]) : close(n,-shift[k])))
    bones.push({parent,local,world,rotation,pitch,name:tokens[i]})
  }
  const low = [Infinity,Infinity,Infinity], high = [-Infinity,-Infinity,-Infinity]
  const skins = new Set()
  for (let i=0;i<N;++i) {
    const p = V+68*i
    const index = d.readUInt32LE(p+64)
    assert.ok(index<K)
    skins.add(index)
    const point = triplet(d,p)
    const normal = triplet(d,p+12), tangent = triplet(d,p+24), bitangent = triplet(d,p+36)
    assert.ok(close(dot(normal,normal),1) && close(dot(tangent,tangent),1) && close(dot(bitangent,bitangent),1))
    assert.ok(close(dot(normal,tangent),0) && close(dot(normal,bitangent),0) && close(dot(bitangent,tangent),0))
    assert.ok(close(dot(cross(tangent,bitangent),normal),1))
    for(let k=0;k<3;++k) {
      assert.ok(Number.isFinite(point[k]))
      low[k] = Math.min(low[k],point[k])
      high[k] = Math.max(high[k],point[k])
    }
    for(let j=0;j<4;++j) {
      const uv = d.readFloatLE(p+48+4*j)
      assert.ok(uv>=0 && uv<=1)
    }
  }
  const extent = sub(high,low)
  assert.ok(extent.every(v=>v>0))
  for(let i=0;i<M;i+=3) {
    const a = d.readUInt16LE(I+2*i), b = d.readUInt16LE(I+2*i+2), c = d.readUInt16LE(I+2*i+4)
    assert.ok(a<N && b<N && c<N)
    const p = triplet(d,V+68*a)
    const winding = cross(sub(triplet(d,V+68*b),p),sub(triplet(d,V+68*c),p))
    const n = triplet(d,V+68*a+12)
    assert.ok(dot(winding,n)<0,'Clockwise triangle required at '+i)
  }
  return {tokens,bones,skins,extent}
}

function verifyMarker(path,d) {
  const ground = path.endsWith('/crosshair02d_lod0.scm') || path.endsWith('/move_lod0.scm')
  const flag = path.endsWith('/flag02d_lod0.scm')
  const V = d.readUInt32LE(16), I = d.readUInt32LE(28), M = d.readUInt32LE(32)
  const sides = new Map([[-1,[]],[1,[]]])
  let cap = false, base = false
  assert.equal(d.readUInt32LE(44),1,path)
  for (let i=0;i<M;++i) {
    const p = V + 68*d.readUInt16LE(I+2*i)
    const [x,y,z] = triplet(d,p), normal = triplet(d,p+12)
    const u = d.readFloatLE(p+48), v = d.readFloatLE(p+52)
    assert.equal(d.readFloatLE(p+56),u,path)
    assert.equal(d.readFloatLE(p+60),v,path)
    assert.ok(Math.abs(x)<=1 && y>=0 && y<=1.25 && Math.abs(z)<=.55,path)
    if (flag && u>0 && u<1) {
      assert.ok(Math.hypot(x,z)<.06,path)
      if (u<.07) {
        assert.ok(y>1,path)
        cap = true
      } else {
        assert.ok(u<.25 && v>.35 && v<.65,path)
        if (y===0) base = true
      }
      continue
    }
    const front = ground ? y : z
    const side = normal[ground ? 1 : 2]
    assert.ok(sides.has(side),path)
    if (ground) assert.ok(y>0 && y<.06,path)
    else assert.ok(Math.abs(z)<.01 && z*side>0,path)
    sides.get(side).push({right:side*x,up:ground ? -z : y,front,u,v})
  }
  if (flag) assert.ok(cap && base,path)
  for (const points of sides.values()) {
    const xs = points.map(p=>p.right), ys = points.map(p=>p.up)
    const width = Math.max(...xs)-Math.min(...xs), height = Math.max(...ys)-Math.min(...ys)
    assert.ok(width>.5 && height>.4,path)
    if (!flag) assert.ok(close(width,height),path)
    for (const {right,up,u,v} of points) {
      assert.ok(close(u,(right-Math.min(...xs))/width),path)
      assert.ok(close(v,(Math.max(...ys)-up)/height),path)
    }
    let area = 0
    for (let i=0;i<points.length;i+=3) {
      const [a,b,c] = points.slice(i,i+3)
      area += ((b.u-a.u)*(c.v-a.v)-(b.v-a.v)*(c.u-a.u))/2
    }
    assert.ok(close(area,1),path)
  }
  assert.ok(sides.get(1)[0].front>sides.get(-1)[0].front,path)
}

function clip(d,frames,duration) {
  assert.equal(d.toString('ascii',0,4),'ANIM')
  assert.equal(d.readUInt32LE(4),5)
  assert.equal(d.readUInt32LE(8),frames)
  assert.equal(d.readFloatLE(12),duration)
  const T=d.readUInt32LE(16), start=d.readUInt32LE(20), A=d.readUInt32LE(28)
  assert.ok(frames>=2 && duration>0 && T>=1 && start>=32 && start<A && A%4===0)
  assert.ok(A+28+frames*(8+28*T)<=d.length)
  assert.deepEqual(Array.from({length:7},(_,i)=>d.readFloatLE(A+4*i)),[0,0,0,1,0,0,0])
  const tokens = names(d,start,A,T)
  const keys = Array.from({length:T},()=>[])
  let moving = false
  for(let f=0;f<frames;f++) {
    const prefix = A+28+(8+28*T)*f
    for(let j=0;j<T;j++) {
      const key = Array.from({length:7},(_,i)=>d.readFloatLE(prefix+8+28*j+4*i))
      assert.ok(key.every(Number.isFinite))
      assert.ok(close(Math.hypot(...key.slice(3)),1))
      if(f>0) {
        const previous = keys[j].at(-1)
        assert.ok(key.slice(3).reduce((sum,q,i)=>sum+q*previous[i+3],0)>=0)
        if(key.some((v,i)=>v!==previous[i])) moving=true
      }
      keys[j].push(key)
    }
  }
  assert.ok(moving)
  return {tokens,keys}
}

// Match the binary32 operation order of CAniPose, VTransform::Compose,
// MultQuadVec and Entity::CalculateAttachedTransform. No fused products.
const f32 = Math.fround
const mul = (x,y)=>f32(x*y)
const add = (x,y)=>f32(x+y)
const diff = (x,y)=>f32(x-y)

function orient([w,x,y,z],[W,X,Y,Z]) {
  return [
    diff(diff(diff(mul(w,W),mul(x,X)),mul(y,Y)),mul(z,Z)),
    diff(add(add(mul(z,Y),mul(w,X)),mul(x,W)),mul(y,Z)),
    diff(add(add(mul(x,Z),mul(w,Y)),mul(y,W)),mul(z,X)),
    diff(add(add(mul(y,X),mul(w,Z)),mul(z,W)),mul(x,Y))
  ]
}

function normalize([w,x,y,z]) {
  const square = add(add(add(mul(w,w),mul(x,x)),mul(y,y)),mul(z,z))
  const inv = f32(1/f32(Math.sqrt(square)))
  return [w,x,y,z].map(v=>mul(v,inv))
}

function rotatePoint([x,y,z],[w,i,j,k]) {
  const r=mul(2,i), s=mul(2,j), t=mul(2,k)
  const xx=mul(i,r), yy=mul(j,s), zz=mul(k,t)
  const xy=mul(i,s), xz=mul(i,t), yz=mul(j,t)
  const xw=mul(w,r), yw=mul(w,s), zw=mul(w,t)
  const row = (u,v,h)=>add(add(mul(x,u),mul(y,v)),mul(z,h))
  return [
    row(diff(1,add(zz,yy)),diff(xy,zw),add(xz,yw)),
    row(add(xy,zw),diff(1,add(zz,xx)),diff(yz,xw)),
    row(diff(xz,yw),add(yz,xw),diff(1,add(yy,xx)))
  ]
}

function bearing(chain,pose,scale=.16) {
  let position=pose.slice(0,3), q=pose.slice(3)
  for (const {local,rotation} of chain) {
    const offset=local.map(v=>mul(v,f32(scale)))
    position=rotatePoint(offset,q).map((v,i)=>add(position[i],v))
    q=orient(rotation,q)
  }
  return [...position,...normalize(q)]
}

function verifyCivilians(rigs) {
  const samples=read('fixtures/T21/children').filter(r=>r[2]==='reference')
  const scale=read('fixtures/T21/scale').map(r=>+r[3])
  assert.deepEqual(scale,[.100000001,.100000001])
  assert.equal(new Set(samples.map(r=>r[0])).size,4)
  for(const row of samples) {
    const [unit,selector]=row
    const [x,y,z,qx,qy,qz,qw]=row.slice(7,14).map(v=>f32(+v))
    const expected=row.slice(15).map(v=>f32(+v))
    const mount=rigs.get('/units/'+unit+'/'+unit+'_lod0.scm')
    assert.deepEqual(mount.tokens,[selector])
    const actual=bearing(mount.bones,[x,y,z,qw,qx,qy,qz],scale[0])
    assert.deepEqual(actual.map(v=>v||0),expected,unit+' public child at '+row[14])
  }
  const base='/units/urc1401/urc1401_lod'
  assert.deepEqual(rigs.get(base+'1.scm').bones,rigs.get(base+'0.scm').bones)
}

// T24's two units differ by a small X rotation when their positions are
// both zero. A correction based on one step below 1 in binary32 fits
// both units. Carry the previous orientation through the operation
// order in Unit::GetBoneLocalTransform before solving the attachment.
function attachedOrientation([w,x,y,z],prior) {
  const d=2**-24
  const local=orient([1-d,f32(Math.SQRT2*d),0,0],prior)
  const [W,X,Y,Z]=orient(local,[prior[0],-prior[1],-prior[2],-prior[3]])
  const sum=(a,b,c,d)=>add(add(add(a,b),c),d)
  return normalize([
    sum(mul(w,W),mul(x,X),mul(y,Y),mul(z,Z)),
    sum(mul(y,-Z),mul(w,-X),mul(x,W),mul(z,Y)),
    sum(mul(z,-X),mul(w,-Y),mul(y,W),mul(x,Z)),
    sum(mul(x,-Y),mul(w,-Z),mul(z,W),mul(y,X))
  ])
}

function verifyKeel({bones,tokens,skins}) {
  const slot=tokens.indexOf('Center_Muzzle')
  assert.equal(slot,13)
  const muzzle=bones[slot]
  assert.equal(muzzle.parent,4)
  assert.deepEqual(muzzle.local,[0,30.602514266967773,-.00000515919828103506])
  assert.equal(tokens[15],'Attachpoint01')
  assert.equal(bones[15].parent,4)
  assert.deepEqual(bones[15].local,[0,5.130435943603516,-230.7019805908203])
  assert.ok(!bones.some(b=>b.parent===15))
  assert.ok(!skins.has(15))
  assert.ok(rotatePoint([0,0,1],bones[15].rotation)[2]<-.99999)
  assert.ok(!bones.some(b=>b.parent===slot))
  assert.ok(!skins.has(slot))
  const direction=rotatePoint([0,0,1],muzzle.rotation)
  assert.ok(direction.every((v,i)=>close(v,[0,-1,0][i])))
}

function verifyCradle({bones,tokens,skins}) {
  const slot=tokens.indexOf('Attachpoint02')
  assert.equal(slot,14)
  assert.equal(bones[slot].parent,4)
  assert.equal(bones[4].parent,0)
  assert.ok(!skins.has(4) && !skins.has(slot))
  const chain=[]
  for (let b=bones[slot];b;b=bones[b.parent]) chain.unshift(b)
  const rows=['units','late-units','small-units'].flatMap(t=>read('fixtures/T24/'+t))
    .filter(row=>row[1]==='reference')
  const groups=Map.groupBy(rows,row=>row[0])
  assert.equal(groups.size,7)
  for (const [trial,samples] of groups) {
    const identity=[1,0,0,0]
    let first=identity, second=identity, prior, tick=5
    for (const [now,units] of Map.groupBy(samples,row=>+row[2])) {
      assert.deepEqual(units.map(r=>r[4]),['uaa0310','zxa0003','uaa0310ef'])
      const [ship,a,b]=units.map(row=>row.slice(9).map(x=>f32(+x)))
      const label=trial+' tick '+now
      const mount=bearing(chain,ship,.04)
      assert.deepEqual(a.slice(0,3),b.slice(0,3),label)
      if (now===6) assert.deepEqual(a.slice(0,3),[0,0,0],label)
      else {
        assert.equal(mount[0],a[0],label)
        assert.equal(mount[2],a[2],label)
        if (now===5) assert.equal(ship[1],a[1],label)
        // Ascent uses the preceding carrier height. Skip unknown heights
        // across sampling gaps unless both observed endpoints are equal.
        else if (now===tick+1 || prior[1]===mount[1]) assert.equal(prior[1],a[1],label)
      }
      while (tick<now) {
        tick++
        first=attachedOrientation(tick===6 ? identity : mount.slice(3),first)
        second=attachedOrientation(first,second)
      }
      assert.deepEqual(first.map(v=>v||0),a.slice(3),label)
      assert.deepEqual(second.map(v=>v||0),b.slice(3),label)
      prior=mount
    }
    assert.ok(tick>=56)
  }
}

function verifyStationaryBeam(chain) {
  const starts=[], moves=[], poses=new Set()
  let active=0
  const rows=['training','supplement','angles'].flatMap(name=>read('fixtures/T27/beam/'+name))
  for (const [trial,samples] of Map.groupBy(rows,row=>row[0])) {
    const beats=Map.groupBy(samples,row=>+row[1])
    if (/^a\d+$/.test(trial)) assert.deepEqual([...beats.keys()],[0,1,2,3])
    let latched=false
    for (const [beat,group] of beats) {
      const phase=group[0][2]
      assert.ok(group.every(row=>row[2]===phase))
      assert.deepEqual(group.map(row=>row.slice(3,5)),[
        ['reference','00100000'],['reference','50100000'],['sim8','00100000'],['sim8','50100000']
      ])
      const [unit,beam,controlUnit,controlBeam]=group.map(row=>row.slice(5).map(n=>f32(+n)))
      assert.deepEqual(unit,controlUnit)
      if (phase==='spawn') {
        assert.equal(beat,0)
        assert.deepEqual(beam,[0,0,0,1,0,0,0])
        assert.deepEqual(controlBeam,beam)
        continue
      }
      const predicted=bearing(chain,unit)
      if (phase==='move') {
        moves.push([trial,beat])
        assert.ok(Math.hypot(...sub(predicted,beam))>.1)
        continue
      }
      if (!latched) {
        assert.equal(phase,'first-active')
        starts.push(trial)
        latched=true
      } else assert.ok(['stationary','warp','idle'].includes(phase))
      active++
      poses.add([...unit,...beam].join(','))
      assert.deepEqual(predicted,beam,trial+' beat '+beat)
    }
  }
  assert.equal(active,176)
  assert.equal(poses.size,78)
  assert.equal(starts.length,27)
  assert.deepEqual(moves,[55,64,90,136].map(beat=>['t09',beat]))
}

test('the direct Cybran turret preserves every stationary beam measurement', () => {
  const path='/units/url0001/url0001_lod0.scm'
  const [,bytes]=models(reference,'sim-42').find(([name])=>name===path)
  const chain=controls(bytes,7)
  assert.equal(chain.length,3)
  verifyStationaryBeam(chain)
})

function verifyConstruction({bones}) {
  const rows=read('fixtures/T30/primary')
  let stationary=0
  const lift=mul(f32(.16),bones[0].local[1])
  assert.deepEqual([bones[0].local[0],bones[0].local[2]],[0,0])
  function publishedHeight(ground,height,index) {
    const start=add(add(ground,height),f32(.1))
    return add(start,mul(f32(.015),diff(add(ground,[2,3.5][index]),start)))
  }
  const sameArm=row=>row.filter((_,k)=>k!==1)
  for (const [name,trial] of Map.groupBy(rows,row=>row[0])) {
    const byArm=Map.groupBy(trial,row=>row[1])
    const reference=byArm.get('reference'), control=byArm.get('sim8')
    assert.deepEqual(byArm.get('empty').map(sameArm),reference.map(sameArm))
    assert.deepEqual(byArm.get('forward').map(sameArm),control.map(sameArm))
    if (name==='idle') {
      assert.deepEqual(reference.map(row=>row[11]),['url0001'])
      continue
    }
    assert.deepEqual(reference.slice(2).map(row=>row[11]),['url0001','ura0001o','ura0002o'])
    const commander=reference[2]
    if (commander[29]!=='-') {
      assert.equal(name,'travel')
      assert.notDeepEqual(byArm.get('walk').slice(3).map(r=>r.slice(12,15)),
        reference.slice(3).map(r=>r.slice(12,15)))
      continue
    }
    stationary++
    assert.deepEqual(reference.slice(0,3).map(sameArm),control.slice(0,3).map(sameArm))
    const ground=f32(+commander[13])
    for (const i of [3,4]) {
      const helper=reference[i]
      assert.equal(+helper[8],+commander[8]+1)
      assert.deepEqual(helper.slice(15,20),commander.slice(15,20))
      assert.deepEqual(sameArm(helper.map((v,k)=>k===13?control[i][13]:v)),sameArm(control[i]))
      assert.equal(publishedHeight(ground,0,i-3),f32(+control[i][13]),name)
      assert.equal(publishedHeight(ground,lift,i-3),f32(+helper[13]),name)
    }
  }
  assert.equal(stationary,7)
  const low=read('fixtures/T30/level').filter(r=>r[0]==='low'&&r[5].startsWith('ura'))
  const arms=Map.groupBy(low,r=>r[1])
  const heights=arm=>arms.get(arm).map(r=>f32(+r[7]))
  assert.deepEqual(heights('reference'),heights('empty'))
  assert.deepEqual([0,1].map(i=>publishedHeight(0,lift,i)),heights('reference'))
  const previous=mul(f32(-.0000036/.16),f32(.16))
  const errors=heights('f3').map((v,i)=>diff(v,publishedHeight(0,previous,i)))
  assert.deepEqual(errors,[2**-26,2**-26])
}

function verifyBearing({bones,tokens,skins}) {
  const slot = tokens.indexOf('Center_Turret')
  assert.equal(slot,7)
  const chain = []
  for (let b=bones[slot];b;b=bones[b.parent]) chain.unshift(b)
  assert.deepEqual(chain.map(b=>tokens.indexOf(b.name)),[0,2,5,7])
  assert.ok(skins.has(5) && skins.has(7))
  verifyStationaryBeam(chain)
  verifyConstruction({bones})
  const single = [{local:[0,0,0],rotation:[1,0,0,0]},
    {local:[0,7.287500381469727,0],rotation:[1,0,0,0]}, {
    local:[-.00329435,1.74405324-1.166,.02751946].map(v=>f32(v/.16)),
    rotation:[1,3*2**-25,0,0]
  }]
  const stationary=[], moving=[], residuals=[]
  for (const [beat,pair] of Map.groupBy(read('fixtures/T09/beam'),row=>+row[0])) {
    assert.deepEqual(pair.map(row=>row[1]),['00100000','50100000'])
    const [unit,beam] = pair.map(row=>row.slice(2).map(n=>f32(+n)))
    if (beat===0) {
      assert.deepEqual(beam,[0,0,0,1,0,0,0])
      continue
    }
    const predicted = bearing(chain,unit)
    if (beat<55) {
      stationary.push(beat)
      assert.deepEqual(predicted,beam,'Latched beam at '+beat)
      const one = bearing(single,unit)
      one.forEach((v,k)=>{ if (v!==beam[k]) residuals.push([beat,k]) })
    } else {
      moving.push(beat)
      assert.ok(Math.hypot(...sub(predicted,beam))>.1)
    }
  }
  assert.deepEqual(stationary,[1,5,13,21,24,29,37,40,50])
  assert.deepEqual(residuals,[[24,0],[24,2],[29,0],[29,2],[37,0],[37,4],[50,2]])
  assert.deepEqual(moving,[55,64,90,136])
  for (let degrees=-360;degrees<=360;degrees++) {
    const yaw=degrees*Math.PI/180
    const w=Math.cos(yaw/2), y=Math.sin(yaw/2)
    const pose=bearing(chain,[0,0,0,f32(w),0,f32(y),0])
    const sideways=-.00329435, forward=.0275195
    const x=sideways*Math.cos(yaw)+forward*Math.sin(yaw)
    const z=forward*Math.cos(yaw)-sideways*Math.sin(yaw)
    assert.ok(Math.hypot(...sub(pose,[x,1.74405324,z]))<2e-7)
    const trim=3*2**-25
    const delta=[w,w*trim,y,-y*trim].map((v,k)=>Math.abs(v-pose[k+3]))
    assert.ok(delta[0]+delta[2]<3e-7 && delta[1]+delta[3]<3e-14)
  }
  const yaw = angle => [f32(Math.cos(angle/2)),0,f32(Math.sin(angle/2)),0]
  function turned(angle) {
    const [root,torso,collar,lens]=chain
    return [root,{...torso,rotation:orient(yaw(angle),torso.rotation)},collar,lens]
  }
  for (let heading=-180;heading<=180;heading+=15) {
    const a=heading*Math.PI/180
    for (let turn=-180;turn<=180;turn+=5) {
      const b=turn*Math.PI/180
      const pose=bearing(turned(b),[0,0,0,...yaw(a)])
      const trim=3*2**-25
      const seat=-.0586263+2*trim*(.48700339+.091053434)
      const x=-.0000004*Math.cos(a)+seat*Math.sin(a)-.00329401*Math.cos(a+b)+.08614575*Math.sin(a+b)
      const z= .0000004*Math.sin(a)+seat*Math.cos(a)+.00329401*Math.sin(a+b)+.08614575*Math.cos(a+b)
      assert.ok(Math.hypot(...sub(pose,[x,1.74405324,z]))<2e-7)
      assert.ok(Math.abs(pose[4]-trim*Math.cos((b-a)/2))<4e-14)
      assert.ok(Math.abs(pose[6]-trim*Math.sin((b-a)/2))<4e-14)
    }
  }
  for (const sign of [-1,1]) {
    const quarter=sign*Math.PI/2
    const unit=[0,0,0,...normalize(yaw(quarter))]
    const q=bearing(turned(f32(-quarter)),unit).slice(3)
    const bits=Array.from(new Uint32Array(new Float32Array(q).buffer))
    assert.deepEqual(bits,[0x3f800000,0x28000000,
      sign>0 ? 0xa8a00001 : 0x28a00001,sign>0 ? 0xb3bffffe : 0x33bffffe])
  }
}

function verifyAttachmentPoints(rigs) {
  for (const [id,slot,name,parent,point] of [
    ['uaa0203',9,'Turret_Muzzle03',4,[0,0.188,0.152]],
    ['uaa0203',10,'Turret_Muzzle04',4,[0,0.188,0.152]],
    ['ues0202',24,'Back_Turret02_Projectile03',5,[0,0.31,-0.04]],
    ['ura0104',4,'Char02',0,[0,-0.175,0.149]],
    ['urs0201',39,'AA_Barrel_L01',5,[0,0.338,-0.062]],
    ['xsl0303',10,'Exhaust_Center',0,[0,0.49,-0.41]],
    ['uaa0303',5,'Contrail_Right',0,[0.48,0,-0.28]],
    ['uaa0304',1,'Muzzle',0,[0,-0.09,0.46]],
    ['uea0104',67,'Back_Up_Muzzle02',31,[0,0.188,-0.048]],
    ['uea0104',72,'Front_Up_Muzzle02',39,[0,0.188,0.482]],
    ['uea0305',4,'Turret_Down_02',0,[0,-0.17,-0.065]],
    ['ura0104',5,'Char03',0,[0.234,-0.175,0.149]],
    ['ura0104',6,'Char01',0,[-0.234,-0.175,-0.149]],
    ['ura0302',3,'Contrail_Right',0,[0.48,0,-0.28]],
    ['url0208',6,'Front_Left_Wake',0,[-0.31,0.002,0.32]],
    ['url0309',3,'Buildpoint_Right',0,[0.23,0.59,0.38]],
    ['url0309',7,'Front_Left_Wake',0,[-0.31,0.002,0.32]],
    ['urs0201',37,'AA_Barrel_R02',5,[0,0.338,-0.062]],
    ['xaa0306',3,'Contrail02',0,[0.48,0,-0.28]],
    ['xea0002',6,'Shell01',0,[0,0.16,0.15]],
    ['xra0305',8,'Exhaust02',0,[0,0.005,-0.41]],
    ['xra0305',10,'Turret_Up_Muzzle_02',4,[0,0.188,0.152]],
    ['xsa0303',2,'Contrail_Right',0,[0.48,0,-0.28]],
    ['xsb2101',4,'Turret_Muzzle_02',3,[0,0.768,0.482]],
    ['xsl0303',11,'Torpedo_Muzzle',0,[0,0.16,0.44]],
  ]) {
    const dims=read('fixtures/T05/scale').find(row=>row[0]===id).slice(2,5).map(Number)
    const model=rigs.get('/units/'+id+'/'+id+'_lod0.scm')
    assert.equal(model.tokens[slot],name,id+' slot '+slot)
    assert.equal(model.bones[slot].parent,parent,id+' parent of '+name)
    assert.ok(model.bones[slot].world.every((v,k)=>close(v,point[k]*dims[k])),id+' '+name)
    assert.ok(!model.skins.has(slot),id+' marker owns a panel at '+slot)
  }
  const carrier=rigs.get('/units/ura0104/ura0104_lod0.scm')
  const hooks=carrier.tokens.flatMap((name,i)=>name.startsWith('Attachpoint') ? [[i,name]] : [])
  const sizes=[['Lrg_', [1,2]], ['Med_', [3,25,22,23]], ['', [7,8,9,10,11,12,13,14,15,16,18,19]]]
  assert.deepEqual(hooks,sizes.flatMap(([size,slots])=>slots.map((i,j)=>[i,'Attachpoint_'+size+'Clamp'+j])).sort((a,b)=>a[0]-b[0]))
  const envelope=read('fixtures/T05/scale').find(([id])=>id==='ura0104').slice(2,5).map(Number)
  for(const [slot,x,z] of [[3,-.12,-.18],[25,.12,-.18],[22,-.12,.18],[23,.12,.18]]){
    assert.ok(carrier.skins.has(slot))
    assert.equal(carrier.bones[slot].parent,0)
    assert.ok(carrier.bones[slot].world.every((v,k)=>close(v,[x,-.31,z][k]*envelope[k])))
  }
  for(const lod of [0,1]){
    const child=rigs.get('/units/ura0104/ura0104_lod'+lod+'.scm')
    assert.equal(child.tokens[4],'Char02')
    assert.ok(!child.skins.has(4))
    if(lod===1)assert.equal(child.tokens.length,13)
    assert.equal(child.tokens[5],'Char03')
    assert.equal(child.tokens[6],'Char01')
    assert.ok(!child.skins.has(5) && !child.skins.has(6))
    assert.equal(rigs.get('/units/xea0002/xea0002_lod'+lod+'.scm').tokens[6],'Shell01')
  }
  const lower=rigs.get('/units/uea0305/uea0305_lod0.scm')
  assert.equal(lower.bones[10].parent,3)
}

test('the complete model provider is deterministic and preserves the measured interfaces',t=>{
  const rigs = new Map(), animations = new Map(), seen = new Set()
  const second = models(reference)
  assert.equal(files.size,1702)
  for (const [path,d] of models(reference)) {
    assert.ok(Buffer.isBuffer(d) && !seen.has(path))
    seen.add(path)
    const [again,copy] = second.next().value
    assert.equal(again,path)
    assert.ok(d.equals(copy),path)
    const [provider,,version,count,duration] = files.get(path)
    assert.match(provider,/\.scd$/)
    assert.equal(+version,5)
    try {
      if(path.endsWith('.scm')) rigs.set(path,mesh(d,+count,path))
      else animations.set(path,clip(d,+count,+duration))
      if(markers.has(path)) verifyMarker(path,d)
      if(path==='/units/uea0001/uea0001_lod0.scm') {
        const reset=Buffer.from(d)
        reset.writeFloatLE(1,reset.readUInt32LE(8)+76)
        assert.throws(()=>mesh(reset,+count,path),assert.AssertionError)
        assert.throws(()=>mesh(d,+count,'/units/uea0001/uea0001_lod1.scm'),assert.AssertionError)
      }
    } catch (e) { throw new Error('Invalid resource '+path,{cause:e}) }
  }
  assert.ok(second.next().done)
  for (const id of ['D04','D07']) for (const seat of [1,2,3,4]) {
    const source = 'fixtures/'+id+'/seat'+seat
    const loaded = new Set()
    for (const [path,,,map,readCount,open] of read(source)) {
      if (!/\.sc[ma]$/.test(path)) continue
      assert.ok(seen.has(path),source+' '+path)
      if (+map || +readCount || +open) loaded.add(path)
    }
    for (const path of markers) {
      if (id==='D07' || path.endsWith('/move_lod0.scm')) assert.ok(loaded.has(path),source+' '+path)
    }
  }
  assert.equal(rigs.size,1436)
  const added=read('fixtures/T47/models-extra').map(([path])=>{
    const r=rigs.get(path)
    assert.equal(r.bones.length,1)
    assert.deepEqual([...r.skins],[0])
    return r.extent
  })
  assert.equal(added.length,2)
  assert.ok(added[0][0]>.29 && added[0][0]<.34)
  assert.ok(added[1][0]>.475 && added[1][0]<.49)
  assert.ok(close(added[0][2],added[1][2]))
  assert.ok(added[0][2]>.78 && added[0][2]<.80)
  const rockets=read('fixtures/T40/models-extra').map(([path])=>{
    const r=rigs.get(path)
    assert.ok(r,path)
    assert.equal(r.bones.length,1)
    assert.deepEqual([...r.skins],[0])
    return [path,r.extent]
  })
  assert.equal(rockets.length,5)
  for(const [path,extent] of rockets.filter(([path])=>path.includes('unpacked'))){
    const [,stowed]=rockets.find(([name])=>name===path.replace('unpacked',''))
    for(const axis of [0,1]) {
      assert.ok(extent[axis]>.45 && extent[axis]<.52,path+' deployed extent '+axis)
      assert.ok(extent[axis]>stowed[axis]+.05)
    }
    assert.ok(close(extent[2],stowed[2]))
  }
  const xsl=rigs.get('/units/xsl0001/xsl0001_lod0.scm')
  const span=read('fixtures/T05/scale').find(([id])=>id==='xsl0001').slice(2,5).map(Number)
  for(const [slot,parent,x,y,z] of [
    [3,0,0,.53,0],[7,3,.383,.766,-.02],[11,7,.383,.598,.04],[20,11,.383,.598,.40],
    [8,3,-.383,.766,-.02],[12,8,-.383,.598,.04],[21,12,-.383,.598,.475],
    [15,7,.354,.76,-.147],[16,8,-.354,.76,-.147]
  ]) {
    const b=xsl.bones[slot]
    assert.equal(b.parent,parent,'xsl0001 parent of slot '+slot)
    assert.ok(b.world.every((v,k)=>close(v,[x,y,z][k]*span[k])),'xsl0001 rest '+slot)
    if(slot!==20&&slot!==21)assert.ok(xsl.skins.has(slot),'xsl0001 vertices '+slot)
  }
  for(const [id,slot,name,parent,point] of [
    ['dra0202',4,'B02',0,[0,0,-.41]],
    ['uaa0204',3,'Contrail_R',0,[.48,0,-.28]],
    ['xsa0203',1,'B01',0,[.181,.024,-.456]],
    ['drl0204',21,'Turret_Muzzle_02',13,[0,.808,.457]],
    ['url0202',6,'Turret_Muzzle02',2,[0,.678,.457]],
    ['xsb3202',0,'XSB3102',-1,[0,0,0]],
    ['xss0202',7,'Projectile01',0,[0,.203,-.34]],
    ['xss0202',10,'Left_Turret01_Muzzle02',4,[-.297,.338,.333]],
    ['xss0202',12,'Right_Turret01_Muzzle02',5,[.297,.338,.333]],
    ['drl0204',22,'Turret_Muzzle_01',13,[0,.808,.457]],
    ['url0202',7,'Turret_Muzzle01',2,[0,.678,.457]],
    ['xss0202',11,'Left_Turret01_Muzzle01',4,[-.297,.338,.333]],
    ['xss0202',13,'Right_Turret01_Muzzle01',5,[.297,.338,.333]],
    ['uaa0304',4,'Left_Contrail',0,[-0.48,0,-0.28]],
    ['uea0302',2,'Contrail_Left',0,[-0.48,0,-0.28]],
    ['uea0304',7,'Projectile02',0,[0,-0.09,0.46]],
    ['ura0204',5,'Contrail_GunL',0,[-0.48,0,-0.28]],
    ['url0309',4,'Buildpoint_Left',0,[-0.23,0.59,0.38]],
    ['xsa0104',36,'Exhaust',0,[0,0.005,-0.41]],
    ['xsa0104',38,'Left_Turret_Barrel_Muzzle02',5,[-0.297,0.188,0.152]],
    ['xsa0104',40,'Right_Turret_Barrel_Muzzle02',6,[0.297,0.188,0.152]],
    ['xsa0202',1,'Bomb_Muzzle',0,[0,-0.09,0.46]],
    ['xsa0203',8,'Left_Muzzle02',5,[-0.297,0.188,0.152]],
    ['xsa0203',10,'Right_Muzzle02',6,[0.297,0.188,0.152]],
    ['xsa0303',3,'Contrail_Left',0,[-0.48,0,-0.28]],
    ['xsa0304',1,'Left_Exhaust',0,[-0.31,0.005,-0.41]],
    ['xsl0309',6,'Turret_Muzzle',4,[0,0.748,0.457]],
    ['ura0203',4,'Exhaust_Right',0,[0.31,0.005,-0.41]],
    ['xsa0204',2,'Contrail_R',0,[0.48,0,-0.28]],
    ['uel0205',4,'Turret_Recoil_Right',2,[0,.678,.2722]],
    ['ueb2304',4,'Turret_Muzzle_Left02',3,[0,.768,.48]],
    ['ueb2304',5,'Turret_Muzzle_Left03',3,[0,.768,.48]],
    ['uaa0304',3,'Right_Contrail',0,[.48,0,-.28]],
    ['uea0302',1,'Contrail_Right',0,[.48,0,-.28]],
    ['uea0304',9,'Contrail_Right',0,[.48,0,-.28]],
    ['uea0305',19,'Turret_Up_Muzzle_02',8,[0,.188,.152]],
    ['ura0104',29,'Front_Left_Leg03_B02',0,[-.31,-.16,.28]],
    ['ura0204',7,'Contrail_GunR',0,[.48,0,-.28]],
    ['url0309',5,'Buildpoint_Center',0,[0,.59,.38]],
    ['xsa0302',2,'Exhaust_Left',0,[-.31,.005,-.41]],
    ['xsa0304',5,'Right_Exhaust',0,[.31,.005,-.41]],
    ['ueb2304',8,'Turret_Muzzle_Right03',3,[0,.768,.48]],
    ['ueb2304',7,'Turret_Muzzle_Right02',3,[0,.768,.48]],
    ['uel0205',9,'Turret_Muzzle_Right',3,[0,.678,.457]],
    ['xaa0202',15,'Contrail_Right',0,[.48,0,-.28]],
    ['ueb2304',9,'Turret_Muzzle_Right01',3,[0,.768,.48]],
    ['ues0202',26,'Back_Turret02_Projectile01',5,[0,.31,-.04]],
    ['xsb2104',5,'Turret_Muzzle02',3,[0,.768,.482]],
    ['ura0203',5,'Exhaust_Left',0,[-.31,.005,-.41]],
    ['dra0202',2,'B04',0,[0,0,-.41]],
    ['drl0204',20,'Turret_Muzzle_03',13,[0,.808,.457]],
    ['uea0304',8,'Contrail_Left',0,[-.48,0,-.28]],
    ['xsa0204',1,'Contrail_L',0,[-.48,0,-.28]],
    ['ues0202',25,'Back_Turret02_Projectile02',5,[0,.31,-.04]],
    ['uel0205',2,'Turret_Barrel',1,[0,.678,.017]],
    ['uel0205',3,'Turret_Recoil_Left',2,[0,.678,.2722]],
    ['uel0205',8,'Turret_Muzzle_Left',3,[0,.678,.457]],
    ['xaa0202',14,'Contrail_Left',0,[-.48,0,-.28]],
    ['ueb2304',6,'Turret_Muzzle_Left01',3,[0,.768,.48]],
    ['xsb2104',4,'Turret_Muzzle01',3,[0,.768,.482]],
    ['xsb2104',6,'Turret_Aiming_Bone',3,[0,.768,.482]]
  ]) {
    const dims=read('fixtures/T05/scale').find(row=>row[0]===id).slice(2,5).map(Number)
    for (const level of [0,1]) {
      const model=rigs.get('/units/'+id+'/'+id+'_lod'+level+'.scm')
      if(level && !model?.bones[slot]) continue
      assert.equal(model.tokens[slot],name,id+' at slot '+slot)
      assert.equal(model.bones[slot].parent,parent,id+' parent of '+name)
      assert.ok(model.bones[slot].world.every((v,k)=>close(v,point[k]*dims[k])),name)
      if(id==='ueb2304' && slot===5 && level===0) {
        assert.ok(!model.skins.has(5))
        assert.ok(!model.skins.has(8))
        assert.deepEqual([...model.skins].sort(),[0,1,2,3])
        assert.equal(model.bones[8].parent,3)
      }
      if(id==='uel0205' && [2,3,4].includes(slot))assert.ok(model.skins.has(slot),name)
    }
  }
  verifyAttachmentPoints(rigs)
  const recoil=rigs.get('/units/uel0303/uel0303_lod0.scm')
  const bounds=read('fixtures/T05/scale').find(([id])=>id==='uel0303').slice(2,5).map(Number)
  assert.equal(recoil.tokens[20],'Barrel_L')
  for(const [slot,parent,x,z] of [[18,3,-.383,.04],[20,18,-.383,.301],[25,20,-.383,.475],
                                  [19,3,.383,.04],[26,19,.383,.475]]) {
    const b=recoil.bones[slot]
    assert.equal(b.parent,parent,'uel0303 parent of slot '+slot)
    assert.ok(b.world.every((v,k)=>close(v,[x,.598,z][k]*bounds[k])))
  }
  assert.ok(recoil.skins.has(20))
  verifyCivilians(rigs)
  const airframe=rigs.get('/units/uaa0310/uaa0310_lod0.scm')
  verifyCradle(airframe)
  verifyKeel(airframe)
  assert.equal(animations.size,266)
  assert.deepEqual(seen,new Set(files.keys()))
  let hits=0, misses=0, callbacks=0
  const external = new Map()
  for (const [path,api,arg,,kind,selector,index,status] of selectors) {
    const data = rigs.get(path)
    if (!data) {
      if (kind==='string' && status==='hit') {
        if (!external.has(path)) external.set(path,new Set())
        external.get(path).add(selector)
      }
      continue
    }
    const {tokens} = data
    if(kind==='string') {
      const i=tokens.indexOf(selector)
      if (status==='miss') {
        assert.equal(i,-1,path)
        misses++
      } else {
        assert.equal(i,+index,path+' '+selector)
        const pivot = /CreateSlider|CreateRotator|CreateThrust/.test(api) ||
          /FootPlant/.test(api) && arg!=='2' || /CreateAimController/.test(api) && arg!=='5' ||
          /CreateBuilderArm/.test(api) && arg!=='4'
        if (pivot) assert.ok(data.skins.has(i),path+' needs a moving part at '+selector)
        if (status==='callback') callbacks++
        else hits++
      }
    }
    if(status==='count') assert.equal(tokens.length,+index)
    if(kind==='number' && status==='hit') {
      for(const range of selector.split(',')) {
        const [lo,hi=lo]=range.split('..').map(Number)
        for(let j=lo;j<=hi;++j) assert.ok(tokens[j])
      }
    }
  }
  assert.deepEqual([hits,misses,callbacks],[4315,269,13])
  let scaled=0
  for(const [id,,x,y,z] of read('fixtures/T05/scale')) {
    const model=rigs.get('/units/'+id+'/'+id+'_lod0.scm')
    if(!model) continue
    scaled++
    for(const [axis,target] of [x,y,z].entries()) {
      const ratio=model.extent[axis]/+target
      assert.ok(ratio>.5 && ratio<1.12,id+' axis '+axis+' extent '+ratio)
    }
  }
  assert.equal(scaled,290)
  for (const [path,{tokens}] of rigs) {
    const top=rigs.get(path.replace(/_lod[12]/,'_lod0'))
    if(top) assert.deepEqual(tokens,top.tokens.slice(0,tokens.length))
  }
  const children = read('fixtures/T08/children')
  const props = new Set(read('fixtures/T02/registry').filter(r=>r[1]==='prop').map(r=>r[2]))
  assert.equal(children.length,655)
  assert.equal(new Set(children.map(r=>r[0])).size,40)
  assert.equal(new Set(children.map(r=>r[2])).size,61)
  for (const [path,expected] of Map.groupBy(children,r=>r[0])) {
    const {tokens,skins} = rigs.get(path)
    assert.equal(expected.length,tokens.length-1)
    for (const [,index,child] of expected) {
      const token = tokens[+index]
      const base = token.replace(/_\d+$/,'')
      assert.equal(base+'_'+index,token)
      assert.equal(path.split('/groups/')[0]+'/'+base+'_prop.bp',child)
      assert.ok(props.has(child) && skins.has(+index))
    }
  }
  let retained = 0
  for (const [path,{tokens}] of animations) {
    const id = path.split('/')[2]
    const model = actors.get(id) ?? '/units/'+id+'/'+id+'_lod0.scm'
    const bound = rigs.get(model)?.tokens
    if(bound) {
      for (const name of tokens) assert.ok(bound.includes(name),path+' '+name)
      assert.ok(tokens.some(t=>rigs.get(model).skins.has(bound.indexOf(t))),path+' needs a moving part')
    } else {
      retained++
      for (const name of tokens) assert.ok(external.get(model)?.has(name),path+' '+name)
    }
  }
  const folds = [...animations].filter(([path])=>/_afold(01)?\.sca$/.test(path))
  assert.equal(folds.length,4)
  for (const [path,{tokens,keys}] of folds) {
    const model = rigs.get(path.replace(/_afold(01)?\.sca$/, '_lod0.scm'))
    const stride = path.includes('/url0106/') ? 2 : 3
    assert.equal(tokens.length,2*stride)
    for (let j=0;j<keys.length;j++) {
      const bone = model.bones[model.tokens.indexOf(tokens[j])]
      if (j % stride) assert.equal(model.tokens[bone.parent],tokens[j-1])
      assert.ok(model.skins.has(model.tokens.indexOf(tokens[j])))
      for (const [i,key] of keys[j].entries()) {
        const t = i/(keys[j].length-1)
        const angle = (j%stride===1 ? 1.28 : -.64)*t*t*(3-2*t)
        assert.deepEqual(key.slice(0,3),bone.local)
        assert.ok(close(2*Math.atan2(key[4],key[3]),angle))
        assert.deepEqual(key.slice(5),[0,0])
      }
    }
  }
  const opened = animations.get('/units/xss0203/xss0203_aopen.sca')
  assert.deepEqual(opened.tokens,['AntiTorpedo'])
  assert.ok(opened.keys[0][0][1] < opened.keys[0].at(-1)[1])
  const twin = rigs.get('/units/ueb2204/ueb2204_lod0.scm')
  for (const [recoil,tip] of [[4,6],[5,7]]) {
    assert.ok(twin.skins.has(recoil))
    assert.equal(twin.bones[recoil].parent,3)
    assert.equal(twin.bones[tip].parent,recoil)
  }
  assert.equal(retained,51)
  t.diagnostic(retained+' clips use observed selectors on retained models')
  const carrier = rigs.get('/units/urs0201/urs0201_lod0.scm')
  const deployment = animations.get('/units/urs0201/urs0201_atransform02.sca')
  const pads = carrier.bones.filter(b=>b.name.includes('Exhaust_Leg'))
  assert.equal(pads.length,6)
  for(const pad of pads) {
    const chain=[]
    for(let b=pad;b;b=carrier.bones[b.parent]) chain.unshift(b)
    let y=0, angle=0
    for(const b of chain) {
      const [x,dy,,cos,,,sin]=deployment.keys[deployment.tokens.indexOf(b.name)].at(-1)
      y += x*Math.sin(angle)+dy*Math.cos(angle)
      angle += 2*Math.atan2(sin,cos)
    }
    assert.ok(close(y,0) && close(angle,0))
  }
  for (const [id,points] of Object.entries({
    uel0001:[[2,8,13,23],[3,9,14,24],[1,5,15,25],[1,6,16,26]],
    ual0001:[[2,8,12,20],[3,9,13,21],[1,5,14,22],[1,6,15,23]],
    url0001:[[1,4,13,20],[3,12,16,23],[2,10,15,22],[2,6,14,21],[2,5,7]],
    xsl0001:[[2,5,22],[4,9,24],[3,7,11,20],[3,8,12,21]]
  })) {
    const {bones,skins} = rigs.get('/units/'+id+'/'+id+'_lod0.scm')
    for(const chain of points) {
      assert.ok(skins.has(chain[0]) && skins.has(chain[1]))
      for(let i=1;i<chain.length;++i) assert.equal(bones[chain[i]].parent,chain[i-1])
      assert.ok(Math.hypot(...bones[chain[1]].local)>0)
    }
    const [,walk] = Array.from(animations).find(([p])=>p.startsWith('/units/'+id+'/'))
    const contacts = points.slice(0,2).map(chain=>{
      const heights = walk.keys[0].map((_,frame) => {
        let y=bones[0].world[1], pitch=bones[0].pitch
        for (const i of chain) {
          const b = bones[i]
          const track = walk.tokens.indexOf(b.name)
          const key = track<0 ? [...b.local,1,0,0,0] : walk.keys[track][frame]
          y += key[1]*Math.cos(pitch)-key[2]*Math.sin(pitch)
          pitch += 2*Math.atan2(key[4],key[3])
        }
        assert.ok(close(pitch,0))
        return y / bones[chain[0]].world[1]
      })
      assert.ok(Math.min(...heights)>-.003 && Math.min(...heights)<0)
      assert.ok(Math.max(...heights)>.12)
      assert.ok(close(heights[0],heights.at(-1)))
      return heights
    })
    assert.ok(contacts[0].every((h,i)=>Math.min(h,contacts[1][i])<=0))
  }
  for (const level of [0,1]) verifyBearing(rigs.get('/units/url0001/url0001_lod'+level+'.scm'))
})

test('the independent readers reject corrupt counts, bindings, ordering, timing and tracks',()=>{
  const m = models(reference)
  let model, animation
  for (const [p,d] of m) {
    if(p==='/units/ual0001/ual0001_lod0.scm') model=d
    if(p==='/units/ual0001/ual0001_awalk.sca') { animation=d; break }
  }
  const B=model.readUInt32LE(8), V=model.readUInt32LE(16), I=model.readUInt32LE(28)
  for(const [off,value] of [[44,23],[B+108+96,1],[V+64,24],[I,65535],[16,B],[V,0x7fc00000]]) {
    const corrupt=Buffer.from(model)
    corrupt.writeUInt32LE(value,off)
    assert.throws(()=>mesh(corrupt,24))
  }
  const [, , , n, duration] = files.get('/units/ual0001/ual0001_awalk.sca')
  const A = animation.readUInt32LE(28)
  assert.throws(()=>clip(animation.subarray(0,-1),+n,+duration))
  for(const [off,value] of [[12,0],[A+36+12,0x7f800000],[28,A+1024]]) {
    const corrupt=Buffer.from(animation)
    corrupt.writeUInt32LE(value,off)
    assert.throws(()=>clip(corrupt,+n,+duration))
  }
  const drift=Buffer.from(animation)
  drift.writeUInt8(drift[32]^32,32)
  const changed=clip(drift,+n,+duration)
  assert.ok(!mesh(model,24).tokens.includes(changed.tokens[0]))
  let tick=0, elapsed=0
  while(elapsed<+duration && ++tick<100) elapsed=Math.fround(elapsed+Math.fround(.1))
  assert.equal(tick,29)
})
