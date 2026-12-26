import {S,C,L,B,pi,tau,constants} from './common.mjs'
import {dds} from './format.mjs'
const {min,max,floor,round,hypot,abs,atan2,cos,sin,tanh,sqrt,imul}=Math
const byte=x=>min(255,max(0,round(x)))
function A(x,z,k){
  let n=imul(x,0x9267891d)^imul(z,0x127412bd)^k
  n=imul(n^(n>>>15),0x85ebca6b)
  n=imul(n^(n>>>13),0xc2b2ae35)
  return ((n^(n>>>16))>>>0)/4294967296
}
function V(x,z,k,p=65536) {
  const i=floor(x),j=floor(z),t=S(0,1,x-i),u=S(0,1,z-j)
  const a=i&(p-1),b=(i+1)&(p-1),c=j&(p-1),d=(j+1)&(p-1)
  return L(L(A(a,c,k),A(b,c,k),t),L(A(a,d,k),A(b,d,k),t),u)
}
function G(u,v,k){
  return .36*V(4*u,4*v,k,4)+.24*V(8*u,8*v,k,8)+.18*V(16*u,16*v,k,16)+.13*V(32*u,32*v,k,32)+.09*V(128*u,128*v,k,128)
}
function rgba(name,u,v,i,j,face,f) {
  if(name==='horizon'){
    const x=2*u-1,y=2*v-1,h=(face===2?1:face===3?-1:-y)/sqrt(x*x+y*y+1)
    const t=S(0,.8,abs(h))**.45
    return [L(196,h>0?39:32,t),L(183,h>0?85:52,t),L(150,h>0?127:49,t)]
  }
  if(name==='depth'){
    const t=S(0,.78,u)
    return [L(73,13,t),L(165,52,t),L(151,85,t),110+144*u]
  }
  if(name==='night'){
    const c=G(u,v,430),w=A(i,j,495)>.9991?53:0
    return [5+11*c+w,12+19*c+w,22+25*c+w]
  }
  if(name==='mist'){
    const c=G(u,v,801)
    return [181+65*c,190+59*c,196+58*c,142*S(.36,.8,c)]
  }
  if(name==='inlay'){
    const x=u-.5,y=v-.5,r=hypot(x,y),t=atan2(y,x),d=abs(sin(t*6))
    const a=B(r,.375,.008,.005)*S(.52,.62,d)
    const b=B(r,.364,.035,.005)+B(r,.438,.005,.005)*S(.03,.11,d)
    const m=B(r,.265,.007,.005)*S(.98,1,abs(cos(t*4))),h=max(a,m)
    return [L(41,238,h),L(47,173,h),L(40,77,h),(b+m)*S(.17,.49,G(u,v,310))*169]
  }
  if(name==='station'){
    const x=abs(u-.5),z=abs(v-.5),d=abs(max(x,z,(x+z)*.715)-.345)
    const a=S(.11,.035,d)*S(.42,.73,G(u,v,38))
    const b=S(.013,.005,d)
    const p=S(.075,.039,min(x,z))*S(.031,.014,d)
    return [L(32,212,p),L(45,172,p),L(44,104,p),max(a*92,b*82,p*171)]
  }
  if(name==='swell'||name==='grit'){
    const k=name==='swell'?919:634,amp=name==='swell'?.12:.012,e=1/128
    function h(u,v){const g=G(u,v,k);return g+amp*cos(tau*(5*u+14*v+g*2))}
    const X=128+185*(h(u-e,v)-h(u+e,v)),Z=128+185*(h(u,v-e)-h(u,v+e))
    return [X,Z,252,X]
  }
  const [color,contrast,k]=name==='vein'?[f.clay,.92,173]:
    name==='shale'?[f.rock,1.4,216]:name==='lichen'?[f.moss,1.2,601]:[[129,128,126],.46,511]
  const m=1+contrast*(G(u,v,k)+.15*V(u*128,v*128,k,128)-.575)
  return color.map(c=>c*m)
}
const cache=new Map()
export function material(name,f,art){
  if(name==='ground')return dds(f.D,[art.ground],true)
  const key=['vein','shale','lichen'].includes(name)?name+[f.rock,f.clay,f.moss].join():name
  if(cache.has(key))return cache.get(key)
  const side=constants.textures[name],planes=[]
  for(let face=0;face<(name==='horizon'?6:1);face++){
    const data=Buffer.alloc(4*side*side)
    for(let j=0,n=0;j<side;j++)for(let i=0;i<side;i++){
      const [r,g,b,a=255]=rgba(name,(i+.5)/side,(j+.5)/side,i,j,face,f)
      data[n++]=byte(b)
      data[n++]=byte(g)
      data[n++]=byte(r)
      data[n++]=byte(a)
    }
    planes.push(data)
  }
  const result=dds(side,planes,true)
  cache.set(key,result)
  return result
}
export function paint(f){
  const {N,D,s,height:H,sea,water}=f
  const half=N*N/4
  const art={
    preview:Buffer.alloc(4*256*256,255),ground:Buffer.alloc(4*D*D,255),A:Buffer.alloc(4*N*N),B:Buffer.alloc(4*N*N),
    ocean:Buffer.alloc(N*N),foam:Buffer.alloc(half),flat:Buffer.alloc(half,255),bias:Buffer.alloc(half,127)
  }
  for(let z=0,j=0;z<N;z+=2)for(let x=0;x<N;x+=2,j++){
    const o=z*(N+1)+x
    const d=water?sea-H[o]/128:0
    const dry=!water||max(H[o],H[o+2],H[o+2*(N+1)],H[o+2*(N+1)+2])>128*sea
    if(d>0){
      art.foam[j]=byte(164*S(3,0,d)*(.4+.6*V(x/5,z/5,s)))
      art.flat[j]=byte(242-82*S(0,9,d))
    }
    art.ocean[4*j]=dry?255:0
    art.ocean[4*j+1]=byte(d*17)
    art.ocean[4*j+2]=art.flat[j]
    art.ocean[4*j+3]=art.foam[j]
  }
  const sampled=new Float32Array(D*D)
  for(let j=0,k=0;j<D;j++)for(let i=0;i<D;i++,k++){
    const x=(i+.5)*N/D,z=(j+.5)*N/D,t=x-floor(x),u=z-floor(z)
    const a=floor(z)*(N+1)+floor(x),b=a+N+1
    sampled[k]=L(L(H[a],H[a+1],t),L(H[b],H[b+1],t),u)/128
  }
  if(f.relay)relayColors(f,art,sampled)
  else atlasColors(f,art,sampled)
  return art
}
function relayColors(field,art,height) {
  const {D,N,s,water,sea,id,clay,moss,rock}=field
  const Q=new Float32Array(D*D)
  const {ground,preview,A:ma,B:mb}=art
  for(let j=0,k=0;j<D;j++)for(let i=0;i<D;i++,k++){
    const x=(i+.5)*N/D,z=(j+.5)*N/D,y=height[k]
    const f=V(x/24,z/24,s)-.5,e=V(x*.69,z*.69,s)-.5,u=V(x*.19,z*.19,s+8)-.5
    const p=x+13*f+3*u+1.1*e,q=z+17*(V(x/42,z/42,s+2)-.5)+6*u+e
    const a=V(p/67,q/50,s+9),b=abs(2*V((p+q*.36)/28,(q-p*.36)/14,s+27)-1)
    const m=.64*a+.28*b+.16*u+.075*e,E=S(.33,.68,m)
    let X,T
    if(id==='relay_plain'){
      const d=abs(q-N/2+6*sin(p/37))
      X=C((E+.66*S(52,2,min(p,N-p,q,N-q)))*S(9,57,d))
      T=S(25,1,d)
    }else{X=C(.36*E+S(26,37,y));T=S(27,22,y)}
    const W=water?S(sea+6,sea-1,y):0
    const c=S(.11,.84,.62*a+.48*b+.28*f)
    const P=C(.2+.42*T+.32*c+.24*u+.19*e+.19*W)
    const M=S(.7,.35,a+.39*f+.15*u+.07*e)*(1-.45*T)
    const K=S(.08,.015,abs(.48-m))
    Q[k]=X*(2*m+.12*K+.13*u+.03*e)+.065*u+.036*e
    const F=.92+.18*f+.19*u+.13*e+.135*A(i,j,s)+.092*K
    for(let n=0;n<3;n++){
      const U=L(L(L(moss[n],clay[n],P),rock[n],X),moss[n],M*.55)
      ground[4*k+2-n]=byte(F*L(U,clay[n]*1.18,W*.9))
    }
    const cell=(floor(x)+floor(z)*N)*4
    ma[cell]=byte(64*M)
    ma[cell+1]=byte(48*X)
    ma[cell+2]=byte(56*P*(1-X))
    ma[cell+3]=byte(48*X*c)
    mb[cell]=byte(24*M*(1-P))
    mb[cell+1]=byte(28*P*P)
    mb[cell+2]=byte(41*X*b)
    mb[cell+3]=byte(35*(W+K*(1-X)))
  }
  for(let j=0,k=0,l=0;j<D;j++)for(let i=0;i<D;i++,k++){
    const nw=i&&j?k-D-1:k,se=i===D-1||j===D-1?k:k+D+1
    const mul=1+tanh((Q[se]-Q[nw])*4)*.52
    for(let n=0;n<3;n++)ground[4*k+n]=byte(ground[4*k+n]*mul)
    if(i%4!==2||j%4!==2)continue
    if(water&&height[k]<sea){
      const d=S(0,11,sea-height[k]),w=G(i/D,j/D,s)*27+A(i,j,s)*5
      preview[l]=byte(157-d*89+w)
      preview[l+1]=byte(156-d*116+w)
      preview[l+2]=byte(59-d*54+w*.8)
    }else{
      const light=(1+.54*tanh((height[se]-height[nw])*1.55))*1.13
      for(let n=0;n<3;n++)preview[l+n]=byte(ground[4*k+n]*light)
    }
    l+=4
  }
}
function atlasColors(field,art,H){
  const {D,N,s,water,sea,levels,clay,moss,rock,height}=field
  const {ground,preview,A:ma,B:mb}=art
  const t=D/256,step=N/D
  let low=Infinity,high=-Infinity
  for(let i=0;i<H.length;i++){low=min(low,H[i]);high=max(high,H[i])}
  const base=water?max(sea,low):low,rise=max(.01,high-base),width=min(3.2,.24*rise)
  const depth=water?max(.5,sea-low,min(sea-levels[2],1.7*(sea-low))):0
  function tone(x){const e=max(0,x-205);return byte(x-e*e/(50+e))}
  const blue=A(2,0,s)-.5,pale=S(167,220,.21*clay[0]+.72*clay[1]+.07*clay[2])
  const angle=A(0,1,s)*pi,scale=7+6*A(1,0,s)
  const c=cos(angle)*scale/D,b=sin(angle)*scale/D
  const soilMap=new Float32Array(D*D),sums=new Float32Array(3*256*256)
  const at=(i,j)=>H[max(0,min(D-1,j))*D+max(0,min(D-1,i))]
  for(let j=0,k=0;j<D;j++)for(let i=0;i<D;i++,k++){
    const y=H[k],dx=at(i+1,j)-at(i-1,j),dz=at(i,j+1)-at(i,j-1)
    const beach=water?S(width,0,y-sea):0
    const h=C((y-base)/rise),cliff=S(.08,.48,sqrt(dx*dx+dz*dz)/(2*step))
    const u=c*i+b*j,v=c*j-b*i,g=A(i,j,s)-.5
    const e=V(u*19,v*19,s+41)-.5,f=V(u*3,v*5,s+11)-.5,w=V(u*.8,v*1.2,s+23)-.5
    const q=v+.86*w+.22*f+.056*e,o=V(u*.73+f*.16,q*1.4,s+28)
    const r=abs(V(u*2,q*9,s+61)*2-1),m=.67*o+.33*r+.29*f+.13*e
    const soil=L(S(.08,.77,m),.94,beach)
    soilMap[k]=soil
    const stone=C(.83*cliff+.76*S(.5,.96,h+.22*f))*(.8+.2*r)
    const crest=S(.84,.99,h+.18*e)*(1-.65*cliff)*S(1,8,rise)
    const band=S(.04,.01,abs(m-.46))
    const shade=.98+.16*g+.26*e+.25*f+.14*w+.09*band
      +.16*tanh((dx*.8+dz*.6)/step)+.17*(r-.46)+.15*beach
    for(let n=0;n<3;n++){
      const face=L(L(moss[n],clay[n],soil),rock[n],stone)
      ground[4*k+2-n]=tone(shade*L(face,205+.16*clay[n],crest*.52))
    }
    const slope=at(i+t,j+t)-at(i-t,j-t)
    const light=tanh(slope*1.7/sqrt(step*t))
    const idx=(floor(i/t)+256*floor(j/t))*3
    if(water&&y<sea){
      const d=(sea-y)/depth,p=S(0,.42,d),a=S(.18,1,d),noise=16*f+7*e+10*w+8*g+13*light
      sums[idx]+=184-38*p-69*a+noise+16*blue
      sums[idx+1]+=199-95*p-68*a+noise-30*blue
      sums[idx+2]+=96-75*p-13*a+noise*.65+29*S(.06,0,d)
    }else{
      const mul=1.1+.39*light-pale*(.17+.12*light)
      for(let n=0;n<3;n++)sums[idx+n]+=ground[4*k+n]*mul
    }
  }
  for(let i=0;i<256*256;i++)for(let n=0;n<3;n++)preview[4*i+n]=tone(sums[3*i+n]/(t*t))
  for(let z=0,idx=0;z<N;z++)for(let x=0;x<N;x++,idx+=4){
    const u=max(0,min(D-1,(x+.5)*D/N-.5)),v=max(0,min(D-1,(z+.5)*D/N-.5))
    const i=min(D-2,floor(u)),j=min(D-2,floor(v)),a=j*D+i,b=a+D
    const E=L(L(soilMap[a],soilMap[a+1],u-i),L(soilMap[b],soilMap[b+1],u-i),v-j)
    const o=z*(N+1)+x,v0=height[o],v1=height[o+1],v2=height[o+N+1],v3=height[o+N+2]
    const range=(max(v0,v1,v2,v3)-min(v0,v1,v2,v3))/128
    const mean=(v0+v1+v2+v3)/512
    const shore=water?S(width,0,abs(mean-sea)):0
    const g=A(x,z,s+71),k=S(.1,.64,range)*(.73+.27*g)
    const c=(1-k)*(1-E),p=(1-k)*E
    ma[idx]=3+61*c
    ma[idx+1]=76*k
    ma[idx+2]=57*p
    ma[idx+3]=37*(k+(1-k)*g*.18)
    mb[idx]=28*c*(1-g)
    mb[idx+1]=2+24*p*g
    mb[idx+2]=38*k*(1-g)
    mb[idx+3]=39*shore+26*E*c
  }
}
