const { sin, cos, abs, hypot, min, max, round, atan2 } = Math

function smooth(a,b,v) {
    const t=min(1,max(0,(v-a)/(b-a)))
    return t*t*(3-2*t)
}

function patch(seed,n) {
    const width = n+2
    let state = seed
    const field=Float32Array.from({length:width*width},()=>{
        state=(Math.imul(state,1664525)+1013904223)>>>0
        return state/2147483648-1
    })
    return (u,v)=>{
        const x=(u+1)*n/2,z=(v+1)*n/2
        const i=Math.floor(x),j=Math.floor(z)
        const s=smooth(0,1,x-i),t=smooth(0,1,z-j),p=j*width+i
        const a=field[p]+(field[p+1]-field[p])*s
        const b=field[p+width]+(field[p+1+width]-field[p+width])*s
        return a+(b-a)*t
    }
}

function sampleField({seed,style,rotation,slots,side}) {
    const c=cos(rotation), s=sin(rotation), a=seed*.167, b=seed*.411
    const broad=patch(seed*719,19), small=patch(seed*173,47), grainy=patch(seed*411,min(117,side/4))
    return (u,v) => {
        const p=c*u+s*v, q=c*v-s*u
        const x=p+.09*sin(5*q+a)+.035*sin(12*p+8*q+b)
        const z=q+.08*sin(6*p+b)+.028*cos(9*p-16*q+a)
        const r=hypot(x,z)
        const ridge=.48*cos(6*x-5*z+b)+.28*cos(12*z+8*x+a)+.17*sin(16*x-18*z+b)
        const detail=.09*broad(u,v)+.043*small(u,v)+.015*grainy(u,v)
        const grain=.38*ridge+detail
        switch(style) {
            case 'inlets': {
                const angle=atan2(z,x)
                return .66-r+.24*cos(angle*(slots+2)+r*2.6+a)+.63*grain
            }
            case 'sound': return abs(x+.224*sin(3.2*z+a))-.255+grain-.35*max(0,r-1)
            case 'channel': return min(abs(x-.127*sin(5*z+b))-.119,abs(.69*x+.41*z-.32)-.047)+.44*grain
            case 'delta': {
                const width=.13+.07*sin(3*x+5*z+b)
                return abs(sin(8*x+1.5*sin(3*z+a)+3*x*z))*.58-width-.085+.54*grain
            }
            case 'swell': return -.06+.51*cos(6*x+2*z+b)*cos(7*z+a)+grain+.18*cos(r*13+b)
            case 'lagoon': return min(r-.35,1.02-r)+.087*cos(5*atan2(z,x)+a)+.48*grain
            case 'quarry': {
                const u=2.4*x+.45, v=2.4*z+.18
                const d=hypot(u-round(u),v-round(v))
                return .22-.77*smooth(.48,.17,d+.15*ridge)+grain
            }
            case 'fault': return .61*Math.tanh(10*(x-.27*z-.13*sin(4*z)))+grain-.42*abs(sin(5*z+b))
            case 'terrace': {
                const h=.78*ridge+.35*sin(4*z+2*x+a)
                return h-.07*sin(17*h)+detail
            }
            case 'fold': return .55*sin(10*x+3*sin(4*z+b)+a)+grain
            case 'mesa': return .62*Math.tanh(7*(ridge+.21*sin(6*x+b)-.16))+detail
            case 'basin': return r-.68+grain
            default: throw Error('Unknown relief '+style)
        }
    }
}

function raise(p,floor) {
    const sample=sampleField(p)
    const n=p.side, stride=n+1, step=max(1,n/512)
    const wet=p.low<p.waterLevels[0]
    const sea=p.waterLevels[0]
    const level=wet ? sea : (p.low+p.high)/2
    const base=new Float64Array((1+n/step)**2)
    const pitch=1+n/step
    let lo=Infinity, hi=-Infinity
    for(let j=0;j<pitch;++j) {
        for(let i=0;i<pitch;++i) {
            const h=sample(2*i*step/n-1,2*j*step/n-1)
            base[j*pitch+i]=h
            lo=min(lo,h)
            hi=max(hi,h)
        }
    }
    const split=wet ? 0 : (lo+hi)/2
    const down=(level-p.low)/(split-lo)
    const up=(p.high-level)/(hi-split)
    for(let z=0;z<=n;++z) {
        const j=Math.floor(z/step), line=j*pitch, next=min(j+1,pitch-1)*pitch, f=z/step-j
        for(let x=0;x<=n;++x) {
            const i=Math.floor(x/step), right=min(i+1,pitch-1), t=x/step-i
            const a=base[line+i]*(1-t)+base[line+right]*t
            const b=base[next+i]*(1-t)+base[next+right]*t
            const d=a+(b-a)*f-split
            floor[z*stride+x]=round(128*(level+d*(d>0?up:down)))
        }
    }
}

export function shape(p,plane,paths,pads) {
    const n=p.side
    const floor=new Uint16Array((n+1)**2)
    raise(p,floor)
    const height=plane*128
    const weights=new Uint8Array(floor.length)
    function grade([x,z],[u,v],radius,fade) {
        const width=radius+fade
        const left=max(0,Math.floor(min(x,u)-width)),right=min(n,Math.ceil(max(x,u)+width))
        const top=max(0,Math.floor(min(z,v)-width)),bottom=min(n,Math.ceil(max(z,v)+width))
        const dx=u-x,dz=v-z,span=dx*dx+dz*dz||1
        for(let j=top;j<=bottom;j++) {
            for(let i=left;i<=right;i++) {
                const t=max(0,min(1,((i-x)*dx+(j-z)*dz)/span))
                const a=i-(x+t*dx), b=j-(z+t*dz)
                const d2=a*a+b*b
                if(d2>width*width)continue
                const k=j*(n+1)+i
                weights[k]=max(weights[k],round(255*smooth(width,radius,Math.sqrt(d2))))
            }
        }
    }
    const spread=min(35,n/44)
    for(const [a,b,w] of paths) grade(a,b,w,spread)
    for(const [center,radius] of pads)grade(center,center,radius,spread*1.4)
    let lowest=-1,highest=-1
    for(let i=0;i<floor.length;i++){
        if(weights[i])floor[i]=round(floor[i]+(height-floor[i])*weights[i]/255)
        else {
            if(lowest===-1||floor[i]<floor[lowest])lowest=i
            if(highest===-1||floor[i]>floor[highest])highest=i
        }
    }
    if(lowest===highest)throw Error('Insufficient undeveloped ground on '+p.id)
    for(const [k,value] of [[lowest,p.low],[highest,p.high]]) {
        if(floor[k]===value*128)continue
        const cx=k%(n+1),cz=Math.floor(k/(n+1)),r=max(14,n*.044)
        for(let j=max(0,Math.ceil(cz-r));j<=min(n,cz+r);j++) {
            for(let i=max(0,Math.ceil(cx-r));i<=min(n,cx+r);i++) {
                const idx=j*(n+1)+i
                const f=smooth(r,0,hypot(cx-i,cz-j))*(1-weights[idx]/255)
                floor[idx]=round(floor[idx]+f*(value*128-floor[idx]))
            }
        }
    }
    return floor
}
