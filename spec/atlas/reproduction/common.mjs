import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export const text = name => readFileSync(new URL('../../'+name, import.meta.url), 'utf8')
export function table(name) {
  const [first,...rows]=text('atlas/'+name+'.tsv').trimEnd().split(/\r?\n/)
  const keys=first.split('\t')
  return rows.map(row=>{
    const values=row.split('\t')
    assert.equal(values.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}
export const constants=JSON.parse(text('atlas/desktop/terrain.json'))
export const duel=JSON.parse(text('reference/scenario-duel.json'))
const relay=table('desktop/relay'), atlas=table('catalog'), palettes=table('palettes')
export const fields=[...relay,...atlas].map(row=>{
  const {id,title,description}=row
  assert.match(id,/^[a-z0-9_]+$/)
  const palette=row.palette?palettes.find(p=>p.palette===row.palette):row
  const rgb=name=>palette[name].match(/../g).map(x=>parseInt(x,16))
  const m=+row.slots, N=+row.side, water=row.water==='on'
  const levels=row.water_y?row.water_y.split(',').map(Number):water?[18,12,3]:[-10000,-10000,-10000]
  const F='/maps/'+id+'.v0001/'
  const armies=row.order.split(',').map(i=>'ARMY_'+i)
  const relay=!row.case
  return {row,id,title,description,m,N,water,levels,sea:levels[0],F,P:F+id,armies,relay,
    rock:rgb('rock'),clay:rgb('clay'),moss:rgb('moss'),s:+row.seed,D:relay?1024:Math.min(1024,N*2),
    starts:[],Mass:[],Hydrocarbon:[],hints:[]}
})
export const C=x=>Math.min(1,Math.max(0,x))
export const L=(a,b,t)=>a+(b-a)*t
export const S=(a,b,x)=>{const t=C((x-a)/(b-a));return t*t*(3-2*t)}
export const B=(x,m,w,e)=>S(w+e,w,Math.abs(x-m))
export const pad=(v,n)=>String(v).padStart(n,'0')
export const pi=Math.PI, tau=2*pi
export const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
export const marker=(type,name,[x,z],y)=>({type,name,x,z,y})
export const node=(layer,name,point,y)=>({...marker(layer+' Path Node',name,point,y),
  graph:layer==='Water'?'DefaultWater2':'Default'+layer,adj:new Set})
export function link(a,b){
  if(a===b)return
  a.adj.add(b.name)
  b.adj.add(a.name)
}
export const snap=v=>Math.floor(v)+.5
export function duelLayout(field) {
  const {N}=field
  field.height=new Uint16Array((N+1)**2).fill(duel.rawHeight)
  for(const [group,type,key] of [['starts','Blank Marker','starts'],['Mass','Mass','mass'],['Hydrocarbon','Hydrocarbon','hydrocarbon']])
    field[group]=duel[key].map(([name,x,y,z])=>marker(type,name,[x,z],y))
}
