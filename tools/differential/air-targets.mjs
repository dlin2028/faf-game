import assert from 'node:assert/strict'
import { table as readTable } from './tables.mjs'
import { fireActor } from './fire.mjs'

function table(name) {
  const file = new URL('../../spec/reference/fixtures/'+name+'.tsv',import.meta.url)
  return readTable(file)
}

export const airReturn = ['hold','move'].flatMap(revisit=>[false,true].map(probe=>({
  id:'fire-return-'+revisit+(probe?'-p':'-a'),kind:'fire',field:'flat',probe,air:true,revisit,
  start:23,cap:200,actors:[{id:'xsl0401',x:44,z:108,dx:-12,dz:-16,heading:0}]
})))

export const airUpgrade = ['idle','issue'].flatMap(nanite=>[false,true].map(probe=>({
  id:'fire-aa-'+nanite+(probe?'-p':'-a'),kind:'fire',field:'flat',probe,air:true,nanite,
  start:630,cap:810,health:[631,660,700,750,808],
  actors:[{id:'url0301',x:212,z:108,dx:-12,dz:-16,heading:270}]
})))

export function airTargets(seed=390) {
  assert(Number.isInteger(seed) && seed>0 && seed<=0xffffffff)
  let value = seed
  function draw() {
    value ^= value<<13
    value ^= value>>>17
    value ^= value<<5
    return value>>>0
  }
  const caps = new Map(table('T306/capabilities').map(r=>[r.id,r]))
  const weapons = Map.groupBy(table('T306/weapons'),r=>r.id)
  const deferred = table('T338/decisions').filter(r=>r.reason==='air-target')
  const decisions = deferred.map(({id,index0,key,tap,prior})=>{
    const {variant,layer,motion} = caps.get(id)
    const reason = variant!=='base' ? variant : motion==='RULEUMT_Air' ? 'airborne shooter' :
      layer!=='Land' ? layer : tap!=='projectile' ? tap : 'selected'
    const index = +index0+1
    assert.equal(key,id+'/'+index)
    if (reason==='selected') {
      const m = fireActor(id).mounts[index-1]
      assert(m && m.min<=20 && m.max>=20 && m.muzzles.length && m.muzzles.every(r=>r.route.length),key)
    }
    return {id,index,key,prior,reason,variant,layer,motion}
  })
  const eligible = new Set(decisions.filter(r=>r.reason==='selected').map(r=>r.id))
  const pilot = ['ueb2104','uab2104','urb2104']
  for(const id of pilot) assert(eligible.delete(id))
  const reach = id=>Math.max(...weapons.get(id).filter(w=>w.manual!=='1').map(w=>+w.maxRadius))
  const rest = [...eligible].sort((a,b)=>reach(b)-reach(a) || (a<b ? -1 : a>b ? 1 : 0))
  const groups = [pilot]
  while(rest.length) groups.push(rest.splice(0,reach(rest[0])>64 ? 1 : 3))
  const cases = groups.flatMap((group,i)=>{
    const start = 18+draw()%9
    const actors = group.map((id,j)=>({
      id,x:44+84*j,z:108,dx:draw()&1 ? 12 : -12,dz:-16,heading:[0,45,90,180,270,315][draw()%6]
    }))
    return [false,true].map(probe=>({
      id:'fire-air-'+seed+'-'+(i+1)+(probe?'-p':'-a'),kind:'fire',field:'flat',
      air:true,actors,start,cap:200,probe
    }))
  })
  return {decisions,cases}
}
