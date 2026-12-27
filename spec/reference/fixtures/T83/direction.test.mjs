import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { records } from '../../audit.mjs'
import { world } from '../T82/frame.mjs'

const f = Math.fround
const same = (a,b) => a.every((x,i)=>x===b[i])
const unit = q => Math.abs(q.reduce((s,x)=>s+x*x,0)-1)<=1e-4
const origin = [0,0,0]
const identity = [1,0,0,0]
const predict = (heading,...chain) => world(chain.map(rotation=>({local:origin,rotation})),
  [...origin,...heading],.085).slice(3)
const data = records(readFileSync(new URL('flight-observations.tsv',import.meta.url),'utf8'))
function pose(place,model,tick,object){
  const id = object<0?81:1342177281+object
  const matches = data.filter(r=>r.place===place&&r.model===model&&+r.tick===tick&&+r.id===id)
  assert.equal(matches.length,1)
  const [r] = matches
  assert.deepEqual([r.parent,r.launcher,r.enabled],object<0?['81','-','-']:['81','81','false'])
  const values = [r.qw,r.qx,r.qy,r.qz].map(x=>f(+x))
  assert.ok(values.every(Number.isFinite))
  return values
}
const situations = ['fixed','near','east','west'].flatMap(place=>[8,43,50].map(tick=>{
  const heading = pose(place,'S31',tick,-1)
  assert.ok(same(heading,pose(place,'R',tick,-1)))
  const target = [0,1,2,3].map(i=>pose(place,'R',tick,i))
  const original = [0,1,2,3].map(i=>pose(place,'S31',tick,i))
  assert.ok(same(target[0],target[1])&&same(target[2],target[3]))
  return {place,tick,heading,target,original}
}))
const start = situations[0]
const turned = situations.find(r=>r.place==='east'&&r.tick===43)
const pitch = start.original[0]
assert.ok(same(start.heading,identity)&&pitch[0]>0&&pitch[1]<0&&!pitch[2]&&!pitch[3])

// Ordered binary32 ranks, merging the two zeros. All intervals are inclusive.
const bytes = new DataView(new ArrayBuffer(4))
function rank(x){
  bytes.setFloat32(0,Math.abs(x))
  return (x<0?-1:1)*bytes.getUint32(0)
}
function value(n){
  bytes.setUint32(0,Math.abs(n))
  return n<0?-bytes.getFloat32(0):bytes.getFloat32(0)
}
function first([lo,hi],predicate){
  let stop = hi+1
  while(lo<stop){
    const mid = Math.floor((lo+stop)/2)
    if(predicate(value(mid)))stop=mid
    else lo=mid+1
  }
  return lo
}
function within(range,target,min,max=min){
  if(!range)return null
  const lo = first(range,x=>max(x)>=target)
  const hi = first(range,x=>min(x)>target)-1
  return lo<=hi?[lo,hi]:null
}
const width = ([a,b]) => b-a+1
const values = range => Array.from({length:width(range)},(_,i)=>value(range[0]+i))
const combinations = axes => axes.reduce((rows,axis)=>rows.flatMap(r=>axis.map(x=>[...r,x])),[[]])
const domain = [rank(-2),rank(2)]
const factor = q => f(1/f(Math.sqrt(q.map(x=>f(x*x)).reduce((a,b)=>f(a+b)))))

// The norm bound in direction.md encloses all possible final scale factors.
function unscaled(target){
  const rows = []
  for(let n=rank(.99994)-1;n<=rank(1.00006)+1;n++){
    const k = value(n)
    const axes = target.map(t=>within(domain,t,x=>f(x*k)))
    if(axes.some(a=>!a))continue
    assert.ok(axes.every(a=>width(a)<=2))
    for(const q of combinations(axes.map(values)))if(factor(q)===k)rows.push(q)
  }
  return rows
}

test('one constant near-unit pitch reproduces all 48 S31 directions after startup',()=>{
  const choices = unscaled(pitch).filter(unit)
  assert.equal(choices.length,421)
  const fits = choices.filter(p=>situations.every(s=>{
    const result = predict(s.heading,p,identity)
    return s.original.every(q=>same(q,result))
  }))
  assert.equal(fits.length,1)
  assert.ok(same(fits[0],pitch))
})

// At identity heading the independent terminal acts in two separate planes.
// The first output increases in both inputs, the second decreases in x.
function plane(r,s){
  const [a,b] = pitch
  const u = (x,y)=>f(f(a*x)-f(b*y))
  const v = (x,y)=>f(f(b*x)+f(a*y))
  let X=domain, Y=domain
  for(let i=0;i<12;i++){
    const [yl,yh] = Y.map(value)
    X=within(X,r,x=>u(x,yl),x=>u(x,yh))
    if(!X)return []
    const [xl,xh] = X.map(value)
    Y=within(Y,s,y=>v(xh,y),y=>v(xl,y))
    if(!Y)return []
  }
  const result = []
  assert.ok(Math.min(width(X),width(Y))<=4)
  if(width(X)<width(Y)){
    for(const x of values(X)){
      const ys=within(within(Y,r,y=>u(x,y)),s,y=>v(x,y))
      if(ys)result.push([[x,x],ys.map(value)])
    }
  }else{
    for(const y of values(Y)){
      const xs=within(within(X,r,x=>u(x,y)),-s,x=>-v(x,y))
      if(xs)result.push([xs.map(value),[y,y]])
    }
  }
  return result
}

// T82 multiplication before normalization. Each component is monotone
// in each independent terminal coordinate with the parent held fixed.
function product([a,b,c,d],[w,x,y,z]){
  return [
    f(f(f(f(w*a)-f(x*b))-f(y*c))-f(z*d)),
    f(f(f(f(z*c)+f(w*b))+f(x*a))-f(y*d)),
    f(f(f(f(x*d)+f(w*c))+f(y*a))-f(z*b)),
    f(f(f(f(y*b)+f(w*d))+f(z*a))-f(x*c))
  ]
}
function excludes(corners,id){
  const parent=product(turned.heading,pitch)
  const rows=corners.map(q=>product(parent,q))
  for(const [i,q] of corners.entries()){
    assert.ok(same(predict(start.heading,pitch,q),start.target[id]))
    assert.ok(same(predict(turned.heading,pitch,q),predict(rows[i])))
  }
  const spans = rows[0].map((_,i)=>{
    const axis=rows.map(r=>r[i])
    return [Math.min(...axis),Math.max(...axis)]
  })
  const low = factor(spans.map(([x,y])=>Math.max(Math.abs(x),Math.abs(y))))
  const high = factor(spans.map(([x,y])=>x<=0&&y>=0?0:Math.min(Math.abs(x),Math.abs(y))))
  return spans.some(([x,y],i)=>{
    const t=turned.target[id][i]
    return t<f(x*(x<0?high:low))||t>f(y*(y<0?low:high))
  })
}

for(const [name,id,expected] of [['front',0,[10,94209]],['aft',2,[135,8978433]]]){
  test(name+' terminals cannot match both fixed 8 and east 43 with the retained pitch',()=>{
    let boxes=0, candidates=0
    for(const [w,x,y,z] of unscaled(start.target[id])){
      for(const left of plane(w,x))for(const right of plane(y,z)){
        const ranges=[...left,...right]
        assert.ok(ranges.every(([a,b])=>a*b>=0))
        const corners=combinations(ranges.map(([a,b])=>a===b?[a]:[a,b]))
        if(!corners.some(unit)){
          const lengths=corners.map(q=>q.reduce((s,n)=>s+n*n,0))
          assert.ok(lengths.every(n=>n<.9999)||lengths.every(n=>n>1.0001))
          continue
        }
        assert.ok(corners.every(unit))
        boxes++
        candidates+=ranges.reduce((n,[a,b])=>n*(rank(b)-rank(a)+1),1)
        assert.ok(excludes(corners,id),'surviving direction interval')
      }
    }
    assert.deepEqual([boxes,candidates],expected)
  })
}
