const {floor, round, hypot, min, max, ceil} = Math

function waypointGraph(hints,layer,y) {
    const graph=layer==='Water'?'DefaultWater2':'Default'+layer
    const points=new Map()
    function node(x,z) {
        const id=x+','+z
        if(!points.has(id)) {
            const name=layer+'Node'+String(points.size).padStart(4,'0')
            const marker={type:layer+' Path Node',row:[name,x,y,z],graph,links:new Set()}
            points.set(id,marker)
            hints.push(marker)
        }
        return points.get(id)
    }
    return ([x,z],[u,v])=>{
        if(x===u&&z===v)return
        const a=node(x,z),b=node(u,v)
        a.links.add(b.row[0])
        b.links.add(a.row[0])
    }
}

function harbors(map,hints,hint) {
    const {cells:[n],floor:vertices,sea,heightScale}=map
    const level=(sea-1.5)/heightScale
    if(level<=0)return
    const water=waypointGraph(hints,'Water',sea)
    const gap=max(16,n/32)
    const wet=([x,z])=>vertices[round(z)*(n+1)+round(x)]<level
    function lane(a,b) {
        const d=ceil(hypot(a[0]-b[0],a[1]-b[1]))
        for(let j=0;j<=d;j++) {
            if(!wet([a[0]+(b[0]-a[0])*j/d,a[1]+(b[1]-a[1])*j/d]))return false
        }
        return true
    }
    const ports=[]
    const grid=new Map()
    for(let z=gap/2;z<n;z+=gap) {
        for(let x=gap/2;x<n;x+=gap) {
            const p=[x,z]
            if(!wet(p))continue
            grid.set(x+','+z,p)
            for(const [u,v] of [[x-gap,z],[x,z-gap],[x-gap,z-gap],[x+gap,z-gap]]) {
                const q=grid.get(u+','+v)
                if(q&&lane(p,q)){
                    water(p,q)
                    ports.push(p)
                }
            }
        }
    }
    const assigned=new Set()
    for(const [,x,,z] of map.starts) {
        let best=null,d=Infinity
        for(const p of ports){
            const distance=hypot(p[0]-x,p[1]-z)
            if(distance<d&&!assigned.has(p)){best=p;d=distance}
        }
        if(!best)break
        assigned.add(best)
        hint('Naval Area',best,sea)
        hint('Naval Rally Point',best,sea)
    }
}

export function networks(map,{roads,stations,y}) {
    const hints=[]
    const hint=(type,[x,z],height=y)=>{
        const name=type+' '+String(hints.length).padStart(3,'0')
        hints.push({type,row:[name,x,height,z]})
    }
    for(const {home,front} of stations) {
        const between=t=>home.map((v,k)=>round(v+(front[k]-v)*t))
        hint('Rally Point',between(.32))
        hint('Defensive Point',between(.65))
        hint('Expansion Area',front)
    }
    for(const layer of ['Land','Amphibious','Air']) {
        const join=waypointGraph(hints,layer,y)
        for(const [a,b] of roads) {
            const count=ceil(hypot(a[0]-b[0],a[1]-b[1])/112)
            let prev=a
            for(let k=1;k<=count;k++) {
                const next=a.map((v,i)=>round(v+(b[i]-v)*k/count))
                join(prev,next)
                prev=next
            }
        }
    }
    if(map.water)harbors(map,hints,hint)
    return hints
}
