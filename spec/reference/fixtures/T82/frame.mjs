import assert from 'node:assert/strict'

const f=Math.fround
const product=(a,b)=>f(a*b)
const sum=(a,b)=>f(a+b)
const sub=(a,b)=>f(a-b)

function compose([w,x,y,z],[a,b,c,d]){
  return [
    sub(sub(sub(product(w,a),product(x,b)),product(y,c)),product(z,d)),
    sub(sum(sum(product(z,c),product(w,b)),product(x,a)),product(y,d)),
    sub(sum(sum(product(x,d),product(w,c)),product(y,a)),product(z,b)),
    sub(sum(sum(product(y,b),product(w,d)),product(z,a)),product(x,c))
  ]
}

function normalize(q){
  const square=q.map(v=>product(v,v)).reduce(sum)
  const factor=f(1/f(Math.sqrt(square)))
  return q.map(v=>product(v,factor))
}

function rotate(v,[w,x,y,z]){
  const twice=(a,b)=>product(a,product(b,2))
  const xx=twice(x,x),yy=twice(y,y),zz=twice(z,z)
  const xy=twice(x,y),xz=twice(x,z),yz=twice(y,z)
  const xw=twice(w,x),yw=twice(w,y),zw=twice(w,z)
  const dot=(...row)=>v.map((n,i)=>product(n,row[i])).reduce(sum)
  return [
    dot(sub(1,sum(zz,yy)),sub(xy,zw),sum(xz,yw)),
    dot(sum(xy,zw),sub(1,sum(zz,xx)),sub(yz,xw)),
    dot(sub(xz,yw),sum(yz,xw),sub(1,sum(yy,xx)))
  ]
}

export function controls(bytes,index) {
  const start=bytes.readUInt32LE(8),end=bytes.readUInt32LE(16)
  const result=[]
  while(index!==-1){
    const offset=start+108*index
    assert.ok(index>=0&&Number.isInteger(index)&&offset+108<=end)
    const data=Array.from({length:7},(_,j)=>bytes.readFloatLE(offset+64+4*j))
    result.unshift({local:data.slice(0,3),rotation:data.slice(3)})
    const parent=bytes.readInt32LE(offset+96)
    assert.ok(parent<index)
    index=parent
  }
  return result
}

export function world(chain,carrier,scale){
  let p=carrier.slice(0,3),q=carrier.slice(3)
  for(const {local,rotation} of chain){
    const d=rotate(local.map(x=>product(x,f(scale))),q)
    p=p.map((x,i)=>sum(x,d[i]))
    q=compose(rotation,q)
  }
  return [...p,...normalize(q)]
}
