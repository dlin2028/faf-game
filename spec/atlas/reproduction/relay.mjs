import {S,B,pi,tau,pad,marker,node,link,snap} from './common.mjs'
const {sin,cos,abs,round,ceil,floor,hypot,atan2,min,max}=Math
const coast=t=>5+19*S(-29,9,t)
function relief(id,r,f,d,w) {
  switch(id){
    case 'relay_tufa_spurs':{
      const t=max(62-r,min(207-r+w,73-abs(r-159)*.43-abs(d)+w))
      return coast(t)+16*B(r,142+f*64,34,31)*B(abs(d)+w,45,5,18)
    }
    case 'relay_ember_terraces':{
      const g=B(r+w,138,9,22),b=B(abs(f)+w*.004,.5,.073,.113)
      const p=max(B(r+w,113,15,26)*B(abs(d),58,10,21),(1-g)*b*S(36,80,r),S(208,246,r+w))
      return 24+9*S(0,.55,p)+14*S(.58,1,p)
    }
    case 'relay_violet_caldera':{
      const j=B(r+w,79,7,27)*S(13,38,abs(d))
      const k=B(abs(f),.45,.028,.16)*B(r+w,178,17,25)
      return 24+j*(15+3*cos(21*f))+k*13+11*S(215,263,r+w)
    }
    case 'relay_verdigris_sound':{
      const v=46+7*sin((r-130)/16)-abs(d+11*sin(r/31))+w
      const t=max(90-r+w,min(208-r+w-abs(d)*.25,v))
      const j=B(r+w,69,2,20)*S(.18,.39,abs(f))
      const k=B(r+w,168,1,24)*S(.29,.48,abs(f))
      return coast(t)+15*j+4*k
    }
    case 'relay_copper_deltas':{
      const b=50-abs(d+.24*(r-154))+w
      const t=min(r-75+w,max(143-r+w,min(b,208-r+w-.19*d)))
      const j=B(r+w*.57,95,4,12)*S(.16,.4,abs(f))
      return coast(t)+13*j
    }
    case 'relay_selenic_reaches':{
      const b=41-hypot(d+w*.48,(r-160)*.81)+w*.66
      const t=max(b,54-r+.4*w)
      const j=B(abs(d),32,1,9)*B(r+w,136,4,20)
      return coast(t)+18*S(27,9,r)+9*j
    }
    default:throw new Error(id)
  }
}
export function relayLayout(field){
  const {id,m,N,row,water,starts,armies,hints}=field
  const shoal=id==='relay_selenic_reaches'
  const R=+row.radius,E=+row.expansion,K=+row.ring
  const step=tau/m,phase=-pi/2-(m%2?0:pi/m)
  const angles=Array.from({length:m},(_,i)=>phase+i*tau/m)
  const W=(a,l,s=0)=>[256+cos(a)*l-sin(a)*s,256+sin(a)*l+cos(a)*s]
  const grid=new Uint16Array((N+1)**2)
  field.height=grid
  for(let z=0,k=0;z<=N;z++)for(let x=0;x<=N;x++,k++){
    const u=(atan2(z-256,x-256)-phase)/step
    const f=u-round(u),r=hypot(z-256,x-256),d=r*sin(f*step)
    const w=(4.1*sin(tau*f+.062*r)+2.3*cos(2*tau*f-.093*r)
      +1.6*sin(.27*r+tau*5*f)+.58*sin(.56*r+tau*11*f))*S(14,126,r)
    let h=relief(id,r,f,d,w)
    if(water&&h<18){
      const p=cos(f*step)*r,q=abs(d)
      const g=sin(p*.057+sin(q*.055))*cos(q*.067-p*.014)+.44*sin(q*.17+p*.115)+.27*cos(p*.28-q*.22)
      h=h+(1.1+g*2.45)*S(15,5,h)
    }
    grid[k]=round(h*128)
  }
  function grade([x,z],a,b){
    for(let j=max(0,ceil(z-b));j<=min(N,z+b);j++)for(let i=max(0,ceil(x-b));i<=min(N,x+b);i++){
      const k=j*(N+1)+i
      grid[k]=round(3072+(grid[k]-3072)*S(a,b,hypot(i-x,j-z)))
    }
  }
  function deposit(p,type='Mass',adjust=true){
    const point=p.map(snap),list=field[type]
    list.push(marker(type,type+' '+pad(list.length,2),point,24))
    if(adjust)grade(point,7,17)
  }
  for(const [i,a] of angles.entries()){
    const home=W(a,R).map(round)
    starts.push(marker('Blank Marker',armies[i],home,24))
    grade(home,36,52)
    for(const s of [-1,1])
      for(const [l,d] of [[R-9,9*s],[R+9,8*s],[R+19,26*s],[E,10*s],[K,7*s]])deposit(W(a,l,d))
    deposit(W(a,R+23,-4),'Hydrocarbon')
    deposit(W(a,E-9,0))
    if(shoal){
      for(let z=-130;z<=130;z++)for(let x=-130;x<=130;x++){
        const p=x*cos(a)+z*sin(a),q=abs(x*sin(a)-z*cos(a))
        if(p<31||p>129||q>16)continue
        const t=B(q,0,7,9)*B(p,80,41,8)
        const y=24-max(0,min(p-49,110-p,30))*.39
        const k=(z+256)*(N+1)+x+256
        grid[k]=round(y*128*t+(1-t)*grid[k])
      }
    }
    if(!water){
      const b=a+pi/m
      grade(W(b,139),16,31)
      for(const s of [-6,6])deposit(W(b,139,s),'Mass',false)
    }
  }
  function hint(type,p,y=24){
    hints.push(marker(type,type+' '+pad(hints.length,2),p.map(round),y))
  }
  function add(layer,p){
    const n=node(layer,layer[0]+pad(hints.length,2),p.map(round),layer==='Water'?18:24)
    hints.push(n)
    return n
  }
  function cycle(nodes){
    for(let i=0;i<nodes.length;i++)link(nodes[i],nodes[(i+1)%nodes.length])
  }
  for(const a of angles){
    hint('Rally Point',W(a,R-18))
    hint('Defensive Point',W(a,R-29))
    hint('Expansion Area',W(a,E))
    if(water){
      hint('Naval Area',W(a,241),18)
      hint('Naval Rally Point',W(a+.09,243),18)
    }
  }
  for(const layer of ['Land','Air','Amphibious']){
    const ring=[]
    for(const a of angles){
      const [p,q,r]=[R,E,K].map(l=>add(layer,W(a,l)))
      link(p,q)
      if(!(layer==='Land'&&shoal))link(q,r)
      ring.push(r)
    }
    cycle(ring)
  }
  if(water){
    const outer=Array.from({length:m*8},(_,i)=>add('Water',W(phase+i*tau/(m*8),240)))
    cycle(outer)
    const inner=[]
    for(const [i,a] of angles.entries()){
      const channel=add('Water',W(a+pi/m,179))
      link(outer[8*i+4],channel)
      if(shoal){
        const item=add('Water',W(a+pi/m,86))
        link(channel,item)
        inner.push(item)
      }
    }
    cycle(inner)
  }
}
