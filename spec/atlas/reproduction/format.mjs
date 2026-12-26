import {constants as cfg,pi} from './common.mjs'
import assert from 'node:assert/strict'

export function dds(side,planes,local){
  const header=Buffer.alloc(128)
  function set(offset,...words){for(const word of words)offset=header.writeUInt32LE(word,offset)}
  const levels=local?1+Math.log2(side):1
  set(0,0x20534444,124,local?0x2100f:0x100f,side,side,4*side,0,levels)
  set(76,32,0x41,0,32,0xff0000,0xff00,0xff,0xff000000,local?0x401008:0x1000,planes.length===6?0xfe00:0)
  const parts=[header]
  for(let image of planes){
    assert.equal(image.length,side*side*4)
    parts.push(image)
    for(let level=1,n=side;level<levels;level++,n/=2){
      const next=Buffer.alloc(n*n)
      for(let y=0,d=0;y<n;y+=2) for(let x=0;x<n;x+=2){
        const t=(x+y*n)*4, b=t+n*4
        for(let j=0;j<4;j++) next[d++]=(image[t+j]+image[t+4+j]+image[b+j]+image[b+4+j]+2)>>2
      }
      parts.push(next)
      image=next
    }
  }
  return parts
}
export function terrain(field,art) {
  const {id,title,N,F,water,levels,height,Mass,Hydrocarbon,starts}=field
  const chunks=[]
  function emit(...parts){chunks.push(...parts)}
  const words=(...values)=>emit(Buffer.from(Uint32Array.from(values).buffer))
  const floats=(...values)=>emit(Buffer.from(Float32Array.from(values).buffer))
  const z=name=>emit(Buffer.from(name+'\0'))
  const path=name=>F+name+'.dds'
  const texture=name=>z(path(name))
  function embedded(side,pixels){
    words(128+pixels.length)
    emit(...dds(side,[pixels],false))
  }
  words(0x1a70614d,2,0xbeeffeed,2)
  floats(N,N)
  emit(Buffer.from(title+'\0','utf16le'))
  words(0)
  embedded(256,art.preview)
  words(60,N,N)
  floats(1/128)
  assert.equal(chunks.reduce((a,b)=>a+b.length,0),262322+2*title.length)
  emit(Buffer.from(height.buffer))
  emit(Buffer.of(0))
  z('TTerrain')
  texture('night')
  texture('horizon')
  words(1)
  z('<default>')
  texture('horizon')
  floats(...cfg.lighting)
  emit(Buffer.of(+water))
  floats(...levels,...cfg.waterAppearance)
  texture('horizon')
  texture('depth')
  floats(...cfg.waterScales)
  for(const pair of cfg.waterScroll){floats(...pair);texture('swell')}
  words(0,18,...cfg.palette.map(v=>parseInt(v,16)))
  floats(0)
  for(const [name,k] of cfg.layers){texture(name); floats(k==='N'?N:k)}
  const decals=[
    [Mass,'inlay',5.4,0],[Hydrocarbon,'inlay',8.6,pi/4],[starts,'station',20,0]
  ]
  if(id==='relay_plain')decals.push([[{x:128,y:16,z:128}],'inlay',28,0])
  const count=decals.reduce((n,[arr])=>n+arr.length,0)
  words(count,0,count)
  let index=0
  for(const [group,name,size,angle] of decals)for(const {x,y,z} of group){
    const p=size/2*Math.cos(angle),q=size/2*Math.sin(angle)
    const bytes=Buffer.from(path(name))
    words(index++,1,2,bytes.length)
    emit(bytes)
    words(0)
    floats(size,size,size,x-p+q,y,z-p-q,0,angle,0,420,0)
    words(0xffffffff)
  }
  words(0,N,N,0)
  embedded(N,art.A)
  embedded(N,art.B)
  words(1)
  embedded(N/2,art.ocean)
  emit(art.foam,art.flat,art.bias,Buffer.alloc(N*N,1))
  floats(N/2,16,N/2,14,2*N,1.246)
  words(32,12)
  floats(...cfg.skyColor)
  texture('mist')
  texture('mist')
  words(0)
  for(let i=0;i<3;i++)texture('mist')
  floats(...cfg.skyLight)
  texture('mist')
  words(4)
  for(let i=1;i<=4;i++)floats(.08*i,.0032/i,-.001/i,.28/i,.07*i)
  words(0,0)
  return chunks
}
