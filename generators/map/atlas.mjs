import { readFileSync } from 'node:fs'
import { shape } from './relief.mjs'
import { networks } from './networks.mjs'

function table(id) {
    const [header,...rows] = readFileSync(new URL('../../spec/atlas/'+id+'.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)
    const fields=header.split('\t')
    return rows.map(line=>{
        const values=line.split('\t')
        if(values.length!==fields.length)throw Error('Invalid '+id+' row')
        return Object.fromEntries(fields.map((f,i)=>[f,values[i]]))
    })
}

const rgb = s => {
    if(!/^[0-9a-f]{6}$/.test(s)) throw Error('Bad palette color')
    return s.match(/../g).map(v=>parseInt(v,16))
}
const palettes=new Map(table('palettes').map(({palette,rock,clay,moss})=>[palette,{rock:rgb(rock),clay:rgb(clay),moss:rgb(moss)}]))

export const atlas=table('catalog').map(r=>{
    if(!palettes.has(r.palette)||!/^[a-z]+(?:_[a-z]+)*$/.test(r.id)||
        ![256,512,1024,2048,4096].includes(+r.side)||!['banks','wheel','fan'].includes(r.plan)) {
        throw Error('Invalid map '+r.id)
    }
    const def={...r,...palettes.get(r.palette),water:r.water==='on',waterLevels:r.water_y.split(',').map(Number),
        order:r.order.split(',').map(k=>'ARMY_'+k),rotation:+r.rotation*Math.PI/180}
    for(const k of ['side','slots','mass','hydro','low','high','seed','rush'])def[k]=Number(r[k])
    return def
})

const {PI,sin,cos,round,hypot,max,min,floor} = Math
const polar=(r,a)=>[r*cos(a),r*sin(a)]
const plus=([x,z],[a,b])=>[x+a,z+b]
const point=(a,b,t)=>a.map((x,i)=>round((1-t)*x+t*b[i]))
const size=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])

function terrainPlan(p) {
    const {side:n,slots,plan,seed,rotation}=p
    const c=n/2, fan=plan==='fan', banks=plan==='banks'
    const wet=p.low<p.waterLevels[0]
    const ground=wet? p.waterLevels[0] : p.low
    const rise=p.high-ground
    const y=round(128*(ground+(wet?min(5,max(.8*rise < 2 ? .8*rise : 2,.29*rise)):.35*rise)))/128
    const paths=[],pads=[],stations=[],roads=[]
    const local=(x,z)=>[round(c+n*(x*cos(rotation)-z*sin(rotation))),round(c+n*(z*cos(rotation)+x*sin(rotation)))]
    const pad=(center,r)=>pads.push([center,r])
    function path(a,b,r) {
        if(size(a,b)<1)return
        paths.push([a,b,r])
    }
    const width=min(22,5+n/98)
    function road(a,b) {
        if(size(a,b)<1)return
        roads.push([a,b])
        path(a,b,width)
    }
    const homeRadius=min(63,21+n/57)
    for(let i=0;i<slots;i++) {
        const side=i%2===0?-1:1
        const j=floor(i/2)
        const k=j+(i%2)*Math.ceil(slots/2)
        const theta=PI+(2*PI*k)/slots+(fan?.075*cos(seed+4*k):0)
        const radius=fan?.315+.034*sin(5*k+seed):.31
        const [u,v]=banks ? [side*.29,.68*((j+.5)/(slots/2)-.5)] : polar(radius,theta)
        const home=local(u,v)
        const spread=fan?.04*sin(k*3+seed):0
        const bend=fan?.034*cos(seed+2*k):0
        const front=banks?local(.164*side,v+.023*sin(3*j+seed)):
            local(...polar(radius*(.58+spread),theta+bend))
        const flank=banks?local(.367*side,.93*v+.04):local(...polar(min(.386,radius+.065),theta-.111))
        path(home,flank,width*.78)
        pad(home,homeRadius)
        pad(front,min(28,10+n/75))
        road(home,front)
        stations.push({home,front,flank,k,theta})
    }
    const common=[]
    if(banks){
        for(let i=0;i<slots;i++){
            const {home,front}=stations[i]
            if(i%2===0) {
                const mid=point(front,stations[i+1].front,.5)
                const offset=(i%4?1:-1)*n*.04
                const bend=plus(mid,polar(offset,rotation+PI/2)).map(round)
                road(front,bend)
                road(bend,stations[i+1].front)
                common.push(bend)
                if(slots===2) {
                    const far=local(0,.21)
                    road(home,far)
                    road(far,stations[1].home)
                }
            }
            if(i>=2) {
                road(front,stations[i-2].front)
                road(home,stations[i-2].home)
            }
        }
    } else {
        const rim=stations.toSorted((a,b)=>a.k-b.k)
        for(let k=0;k<slots;k++){
            const a=rim[k],b=rim[(k+1)%slots]
            const mid=a.theta+PI/slots
            const r=slots===2?.13:.127+.045*(1+sin(seed+3*k))
            const junction=local(...polar(r,mid))
            road(a.front,junction)
            road(junction,b.front)
            common.push(junction)
            if(fan||(!wet&&slots>3)){
                const route=local(...polar(.338+.042*sin(seed+5*k),mid))
                road(a.home,route)
                road(route,b.home)
            }
        }
    }
    return {y,stations,common,paths,pads,roads,pad,path}
}

function resources(p,plan) {
    const {side:n,slots,seed}=p
    const {stations,common,pad,path,y}=plan
    const mass=[],hydrocarbon=[],starts=stations.map(({home:[x,z]},i)=>[p.order[i],x,y,z])
    const taken=starts.map(([,x,,z])=>[x,z])
    const safe=([x,z])=>min(x,z,n-x,n-z)>=9&&taken.every(([a,b])=>max(Math.abs(a-x),Math.abs(b-z))>=6)
    function place(center,offset,isHydro=false) {
        for(let i=0;i<300;i++) {
            const delta=i===0?offset:polar(5.7*Math.sqrt(i),seed+i*2.39996322973)
            const site=plus(center,delta).map(v=>floor(v)+.5)
            if(!safe(site))continue
            taken.push(site)
            const list=isHydro?hydrocarbon:mass
            const name=(isHydro?'Hydrocarbon ':'Mass ')+String(list.length).padStart(3,'0')
            list.push([name,site[0],y,site[1]])
            pad(site,isHydro?8:6)
            path(center,site,4.5)
            return
        }
        throw Error('No safe resource site for '+p.id)
    }
    for(const {home} of stations) {
        for(const x of [-9.5,9.5]) for(const z of [-9.5,9.5])place(home,[x,z])
    }
    const shared = n<=512 && slots<=4
    if(shared) {
        const center=[n/2,n/2]
        pad(center,13)
        for(const junction of common)path(center,junction,5.5)
        for(let i=0;i<slots;i++)place(center,polar(7,p.rotation+2*PI*i/slots))
    }
    for(const s of stations) {
        const {home,front,flank}=s
        const angle=Math.atan2(front[1]-home[1],front[0]-home[0])
        if(p.hydro>=slots)place(home,polar(19,angle+PI/2),true)
        const midway=point(home,front,.46)
        const link=common[s.k%common.length]
        const sites=[front,front,flank,midway,front,flank,midway,link,link,flank,front,midway]
        for(let k=0;k<floor(p.mass/slots)-4-Number(shared);k++){
            const anchor=sites[k%sites.length]
            place(anchor,polar(6+floor(k/5)*3,angle+k*2.39996322973))
        }
        for(let j=1;j<floor(p.hydro/slots);j++)place(front,polar(13,angle+PI/2*j),true)
    }
    for(const [amount,isHydro] of [[p.mass,false],[p.hydro,true]]) {
        const count=amount%slots
        for(let i=0;i<count;i++) {
            const central=count===1&&p.style!=='lagoon'
            const anchor=central?[n/2,n/2]:common[floor(i*common.length/count)]
            if(central){
                const closest=common.toSorted((a,b)=>size(a,anchor)-size(b,anchor))[0]
                path(closest,anchor,6)
            }
            place(anchor,central?[0,0]:polar(9,seed+i*2*PI/count),isHydro)
        }
    }
    return {starts,mass,hydrocarbon}
}

export function world(p) {
    const plan=terrainPlan(p)
    const sites=resources(p,plan)
    const map={
        atlas:true,id:p.id,title:p.title,description:p.description,seed:p.seed,release:1,
        cells:[p.side,p.side],heightScale:1/128,noRushRadius:p.rush,
        water:p.water,waterLevels:p.waterLevels,sea:p.waterLevels[0],landmarks:[],
        rock:p.rock,clay:p.clay,moss:p.moss,...sites,
        floor:shape(p,plan.y,plan.paths,plan.pads)
    }
    map.hints=networks(map,plan)
    return map
}
