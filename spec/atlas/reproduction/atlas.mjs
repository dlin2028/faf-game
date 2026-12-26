import {pi,tau,polar,C,S,L,pad,marker,node,link,snap} from './common.mjs'
import assert from 'node:assert/strict'
const {round,ceil,floor,max,min,sqrt,hypot,atan2,sin,cos,tanh,abs}=Math
const dist=(p,q)=>hypot(q[0]-p[0],q[1]-p[1])
const plus=(p,q)=>[p[0]+q[0],p[1]+q[1]]
const M=(p,q,t)=>p.map((v,i)=>round((1-t)*v+t*q[i]))
export function atlasLayout(field){
  const {N,m,s,sea,row,armies}=field
  const {style,plan}=row
  const mass=+row.mass, hydro=+row.hydro, lo=+row.low, hi=+row.high
  const a=+row.rotation*pi/180, wet=lo<sea, g=wet?sea:lo, d=hi-g
  const Y=round(128*(g+(wet?min(5,max(min(.8*d,2),.29*d)):.35*d)))/128
  const P=([x,z])=>[round(N/2+N*(x*cos(a)-z*sin(a))),round(N/2+N*(z*cos(a)+x*sin(a)))]
  const w=min(22,5+N/98), O=[N/2,N/2]
  const stations=[],pads=[],roads=[],paths=[],J=[]
  function path(p,q,r){
    if(dist(p,q)>=1)paths.push([p,q,r])
  }
  function road(p,q){
    if(dist(p,q)<1)return
    path(p,q,w)
    roads.push([p,q])
  }
  function chain(p,j,q){road(p,j);road(j,q)}
  for(let i=0;i<m;i++){
    const j=floor(i/2), k=j+(i%2)*ceil(m/2), b=i%2?1:-1
    let home,front,flank,theta=pi+tau*k/m
    if(plan==='banks'){
      const v=.68*((j+.5)/(m/2)-.5)
      home=P([b*.29,v])
      front=P([.164*b,v+.023*sin(3*j+s)])
      flank=P([.367*b,.93*v+.04])
    }else{
      let r=.31,spread=0,bend=0
      if(plan==='fan'){
        theta+=.075*cos(s+4*k)
        r=.315+.034*sin(5*k+s)
        spread=.04*sin(k*3+s)
        bend=.034*cos(s+2*k)
      }
      home=P(polar(r,theta))
      front=P(polar(r*(.58+spread),theta+bend))
      flank=P(polar(min(.386,r+.065),theta-.111))
    }
    stations.push({home,front,flank,k,theta})
    field.starts.push(marker('Blank Marker',armies[i],home,Y))
    path(home,flank,.78*w)
    pads.push([home,min(63,21+N/57)],[front,min(28,10+N/75)])
    road(home,front)
  }
  if(plan==='banks'){
    for(let i=0;i<m;i++){
      const {home,front}=stations[i]
      if(i%2===0){
        const other=stations[i+1]
        const j=plus(M(front,other.front,.5),polar((i%4?.04:-.04)*N,a+pi/2)).map(round)
        J.push(j)
        chain(front,j,other.front)
        if(m===2)chain(home,P([0,.21]),other.home)
      }
      if(i>=2){
        road(front,stations[i-2].front)
        road(home,stations[i-2].home)
      }
    }
  }else{
    const order=[...stations].sort((a,b)=>a.k-b.k)
    for(const {theta,home,front,k} of order){
      const next=order[(k+1)%m]
      const t=theta+pi/m, r=m===2?.13:.127+.045*(1+sin(s+3*k))
      const j=P(polar(r,t))
      J.push(j)
      chain(front,j,next.front)
      if(plan==='fan'||(!wet&&m>3))chain(home,P(polar(.338+.042*sin(s+5*k),t)),next.home)
    }
  }
  const occupied=stations.map(x=>x.home)
  function place(anchor,delta,type='Mass'){
    for(let i=0;i<300;i++){
      const p=plus(anchor,i?polar(5.7*sqrt(i),s+i*2.39996322973):delta).map(snap)
      const [x,z]=p
      if(min(x,z,N-x,N-z)<9||occupied.some(([u,v])=>max(abs(u-x),abs(v-z))<6))continue
      occupied.push(p)
      const sites=field[type]
      sites.push(marker(type,type+' '+pad(sites.length,3),p,Y))
      pads.push([p,type==='Mass'?6:8])
      path(anchor,p,4.5)
      return
    }
    throw new Error(field.id)
  }
  for(const {home} of stations)for(const x of [-9.5,9.5])for(const z of [-9.5,9.5])place(home,[x,z])
  const shared=Number(N<=512&&m<=4)
  if(shared){
    pads.push([O,13])
    for(const j of J)path(O,j,5.5)
    for(let i=0;i<m;i++)place(O,polar(7,a+tau*i/m))
  }
  for(const {home,front:A,flank:B,k} of stations){
    const D=M(home,A,.46),Q=J[k%J.length]
    const t=atan2(A[1]-home[1],A[0]-home[0])
    if(hydro>=m)place(home,polar(19,t+pi/2),'Hydrocarbon')
    const anchors=[A,A,B,D,A,B,D,Q,Q,B,A,D]
    for(let l=0;l<floor(mass/m)-4-shared;l++)
      place(anchors[l%12],polar(6+floor(l/5)*3,t+l*2.39996322973))
    for(let j=1;j<floor(hydro/m);j++)place(A,polar(13,t+pi/2*j),'Hydrocarbon')
  }
  for(const [type,c] of [['Mass',mass%m],['Hydrocarbon',hydro%m]]){
    if(c===1&&style!=='lagoon'){
      const nearest=J.reduce((p,q)=>dist(O,p)<=dist(O,q)?p:q)
      path(nearest,O,6)
      place(O,[0,0],type)
    }else for(let i=0;i<c;i++)place(J[floor(i*J.length/c)],polar(9,s+i*2*pi/c),type)
  }
  const weights=new Uint8Array((N+1)**2)
  const fade=min(35,N/44)
  function protect([x,z],[endX,endZ],radius,f){
    const reach=radius+f,vx=endX-x,vz=endZ-z,norm=vx*vx+vz*vz
    const left=max(0,ceil(min(x,endX)-reach)),right=min(N,floor(max(x,endX)+reach))
    const top=max(0,ceil(min(z,endZ)-reach)),bottom=min(N,floor(max(z,endZ)+reach))
    for(let j=top;j<=bottom;j++)for(let i=left,k=j*(N+1)+left;i<=right;i++,k++){
      if(weights[k]===255)continue
      const u=norm?C(((i-x)*vx+(j-z)*vz)/norm):0
      const dx=i-(x+vx*u),dz=j-(z+vz*u)
      const weight=round(255*S(reach,radius,sqrt(dx*dx+dz*dz)))
      if(weight>weights[k])weights[k]=weight
    }
  }
  for(const [p,r] of pads)protect(p,p,r,1.4*fade)
  for(const [p,q,r] of paths)protect(p,q,r,fade)
  field.height=relief(field,a,lo,hi,wet,Y,weights)
  hints(field,stations,roads,Y)
}
function patch(state,n){
  const values=new Float32Array((n+2)**2)
  for(let i=0;i<values.length;i++){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    values[i]=state/2147483648-1
  }
  return (u,v)=>{
    const x=(u+1)*n/2,z=(v+1)*n/2
    const i=floor(x),j=floor(z),r=S(0,1,x-i),t=S(0,1,z-j)
    const p=i+j*(n+2),q=p+n+2
    return L(L(values[p],values[p+1],r),L(values[q],values[q+1],r),t)
  }
}
function relief({N,s,m,sea,row},a,lo,hi,wet,Y,weights){
  const h=max(1,N/512),side=N/h+1
  const coarse=new Float64Array(side*side)
  const n1=patch(s*719,19),n2=patch(s*173,47),n3=patch(s*411,min(117,N/4))
  const A=s*.167,B=s*.411
  function surface(u,v){
    const p=cos(a)*u+sin(a)*v,q=cos(a)*v-sin(a)*u
    const x=p+.09*sin(5*q+A)+.035*sin(12*p+8*q+B)
    const z=q+.08*sin(6*p+B)+.028*cos(9*p-16*q+A)
    const r=hypot(x,z)
    const D=.48*cos(6*x-5*z+B)+.28*cos(12*z+8*x+A)+.17*sin(16*x-18*z+B)
    const F=.09*n1(u,v)+.043*n2(u,v)+.015*n3(u,v)
    const G=.38*D+F
    switch(row.style){
      case 'inlets':return .66-r+.24*cos(atan2(z,x)*(m+2)+r*2.6+A)+.63*G
      case 'sound':return abs(x+.224*sin(3.2*z+A))-.255+G-.35*max(0,r-1)
      case 'channel':return min(abs(x-.127*sin(5*z+B))-.119,abs(.69*x+.41*z-.32)-.047)+.44*G
      case 'delta':return abs(sin(8*x+1.5*sin(3*z+A)+3*x*z))*.58-(.13+.07*sin(3*x+5*z+B))-.085+.54*G
      case 'swell':return -.06+.51*cos(6*x+2*z+B)*cos(7*z+A)+G+.18*cos(r*13+B)
      case 'lagoon':return min(r-.35,1.02-r)+.087*cos(5*atan2(z,x)+A)+.48*G
      case 'quarry':{
        const U=2.4*x+.45,V=2.4*z+.18,d=hypot(U-round(U),V-round(V))
        return .22-.77*S(.48,.17,d+.15*D)+G
      }
      case 'fault':return .61*tanh(10*(x-.27*z-.13*sin(4*z)))+G-.42*abs(sin(5*z+B))
      case 'terrace':{
        const H=.78*D+.35*sin(4*z+2*x+A)
        return H-.07*sin(17*H)+F
      }
      case 'fold':return .55*sin(10*x+3*sin(4*z+B)+A)+G
      case 'mesa':return .62*tanh(7*(D+.21*sin(6*x+B)-.16))+F
      case 'basin':return r-.68+G
      default:throw new Error(row.style)
    }
  }
  let smallest=Infinity,largest=-Infinity
  for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k++){
    coarse[k]=surface(2*i*h/N-1,2*j*h/N-1)
    smallest=min(smallest,coarse[k])
    largest=max(largest,coarse[k])
  }
  const split=wet?0:(smallest+largest)/2,level=wet?sea:(lo+hi)/2
  const down=(level-lo)/(split-smallest),up=(hi-level)/(largest-split)
  const grid=new Uint16Array((N+1)**2)
  let mn=-1,mx=-1
  for(let z=0,k=0;z<=N;z++)for(let x=0;x<=N;x++,k++){
    const i=floor(x/h),j=floor(z/h),t=x/h-i,u=z/h-j
    const i1=min(side-1,i+1),j1=min(side-1,j+1)
    const v0=coarse[j*side+i]*(1-t)+coarse[j*side+i1]*t
    const v1=coarse[j1*side+i]*(1-t)+coarse[j1*side+i1]*t
    const d=L(v0,v1,u)-split,word=round(128*(level+d*(d>0?up:down)))
    grid[k]=round(word+(128*Y-word)*weights[k]/255)
    if(!weights[k]){
      if(mn<0||grid[k]<grid[mn])mn=k
      if(mx<0||grid[k]>grid[mx])mx=k
    }
  }
  assert.notEqual(mn,mx)
  for(const [i,target] of [[mn,lo],[mx,hi]]){
    if(grid[i]===128*target)continue
    const r=max(14,N*.044),x=i%(N+1),z=floor(i/(N+1))
    for(let j=max(0,ceil(z-r));j<=min(N,z+r);j++)for(let a=max(0,ceil(x-r));a<=min(N,x+r);a++){
      const k=j*(N+1)+a,d=hypot(a-x,j-z)
      if(d>r)continue
      const f=S(r,0,d)*(1-weights[k]/255)
      grid[k]=round(grid[k]+f*(128*target-grid[k]))
    }
  }
  return grid
}
function hints({N,sea,water,height,hints},stations,roads,Y){
  function hint(type,p,y){hints.push(marker(type,type+' '+pad(hints.length,3),p,y))}
  for(const {home,front} of stations){
    const point=t=>home.map((v,i)=>round(v+(front[i]-v)*t))
    hint('Rally Point',point(.32),Y)
    hint('Defensive Point',point(.65),Y)
    hint('Expansion Area',front,Y)
  }
  function nodes(layer,y){
    const list=new Map()
    return p=>{
      const key=p.join()
      if(!list.has(key)){
        const entry=node(layer,layer+'Node'+pad(list.size,4),p,y)
        hints.push(entry)
        list.set(key,entry)
      }
      return list.get(key)
    }
  }
  function interpolate(a,b,j,q){return a.map((v,i)=>v+(b[i]-v)*j/q)}
  for(const layer of ['Land','Amphibious','Air']){
    const get=nodes(layer,Y)
    for(const [a,b] of roads){
      const q=ceil(dist(a,b)/112)
      let previous=get(a)
      for(let j=1;j<=q;j++){
        const next=get(interpolate(a,b,j,q).map(round))
        link(previous,next)
        previous=next
      }
    }
  }
  if(!water||sea<=1.5)return
  const get=nodes('Water',sea),d=max(16,N/32),ports=[]
  const qualifies=([x,z])=>x>=0&&z>=0&&x<=N&&z<=N&&height[round(z)*(N+1)+round(x)]<128*(sea-1.5)
  for(let z=d/2;z<N;z+=d)for(let x=d/2;x<N;x+=d){
    const a=[x,z]
    if(!qualifies(a))continue
    outer:for(const offset of [[-d,0],[0,-d],[-d,-d],[d,-d]]){
      const b=plus(a,offset)
      if(!qualifies(b))continue
      const q=ceil(dist(a,b))
      for(let j=0;j<=q;j++)if(!qualifies(interpolate(a,b,j,q)))continue outer
      link(get(a),get(b))
      ports.push(a)
    }
  }
  const unused=new Set(ports)
  for(const {home} of stations){
    if(!unused.size)break
    let p,best=Infinity
    for(const a of unused){
      const d=dist(home,a)
      if(d<best){best=d;p=a}
    }
    unused.delete(p)
    hint('Naval Area',p,sea)
    hint('Naval Rally Point',p,sea)
  }
}
