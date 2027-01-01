import assert from 'node:assert/strict'
import { sha256 } from '../files.mjs'
import { table } from './tables.mjs'
import { targetRoute } from './ground-targets.mjs'

const fixture=name=>table(new URL('../../spec/reference/fixtures/'+name+'.tsv',import.meta.url))
const prior=new Map(fixture('T466/operations').map(r=>[r.id,r]))
const weapons=new Map(fixture('T306/weapons').filter(w=>w.index0==='0').map(w=>[w.id,w]))
const sources=fixture('T306/capabilities').filter(r=>{
  const op=prior.get(r.id),w=weapons.get(r.id)
  return r.variant==='base' && r.layer==='Water' && r.motion==='RULEUMT_None'
    && op.matched==='-' && op.different==='-' && w?.category==='Anti Navy'
    && w.hasProjectile==='1' && w.manual==='0'
}).map(r=>r.id).sort()
assert.equal(sources.length,9)

function approach(name,x,heading,start){
  return sources.flatMap(id=>[false,true].map(probe=>({
    id:'fire-coast-'+name+'-'+id+'-'+(probe?'p':'a'),
    kind:'fire',field:'beach',probe,start,cap:200,health:[21,50,100,150,198],
    actors:[{id,x,z:192,dx:104-x,dz:0,heading}],
  })))
}

const east=approach('east',80,90,8),west=approach('west',136,35,19)
const fixed=r=>r.actors[0].id!=='xrb2308'
const discarded=[...east,...west].filter(r=>!fixed(r))

const gaps=new Set(fixture('T477/operations')
  .filter(r=>r.untested.split(',').includes('weapons')).map(r=>r.id))
const mobile=fixture('T306/capabilities').filter(r=>gaps.has(r.id) && r.variant==='base' &&
  ['Water','Sub'].includes(r.layer) && r.categories.split(',').includes('MOBILE'))
assert.equal(mobile.length,38)
const guns=Map.groupBy(fixture('T306/weapons').filter(w=>w.manual==='0'),w=>w.id)
const fleet=mobile.filter(({id})=>{
  const mounts=guns.get(id)??[]
  const clear=mounts.every(w=>+w.maxRadius<Math.hypot(224-128,192-32))
  return clear && mounts.some(w=>w.hasProjectile==='1' && w.dummy==='0' &&
    !['Anti Air','Defense'].includes(w.category) && +w.damage>0 && +w.minRadius<=24 && +w.maxRadius>=24)
})
assert.equal(fleet.length,28)

function fleetApproach(turn){
  const x=turn?128:80
  return fleet.flatMap(({id})=>{
    const [a,b]=Buffer.from(sha256('3840/'+id),'hex')
    const heading=turn?a%121-60:90
    return [false,true].map(probe=>({
      id:'fire-fleet-'+(turn?'turn':'east')+'-'+id+'-'+(probe?'p':'a'),
      kind:'fire',field:'beach',probe,start:turn?8+b%12:8,cap:200,health:[21,50,100,150,198],
      actors:[{id,x,z:192,dx:104-x,dz:0,heading}],
    }))
  })
}

const fresh=new Set(fixture('T684/operations')
  .filter(r=>r.untested.split(',').includes('weapons')).map(r=>r.id))
const screens=fixture('T306/capabilities').filter(r=>
  fresh.has(r.id)&&r.variant==='base'&&r.layer==='Water'&&r.motion==='RULEUMT_Water'&&
  guns.get(r.id)?.some(w=>w.category==='Anti Air'&&w.hasProjectile==='1'&&
    w.firingLayers.split(',').includes('Water>Air')))
  .map(r=>r.id).sort()
function shipCrossing(id){
  return [false,true].map(probe=>({
    id:'fire-fleet-intercept-'+id+'-'+(probe?'p':'a'),
    kind:'fire',field:'beach',air:true,probe,seed:711,start:8,cap:400,
    health:[9,20,40,60,80,100,150,200,250,300,350,398],
    actors:[{id,x:80,z:192,dx:12,dz:-16,heading:90}]
  }))
}

export const coastalFamilies={
  fleetInterceptPilot:screens.slice(0,1).flatMap(shipCrossing),
  fleetIntercept:screens.slice(1).flatMap(shipCrossing),
  fleetInterceptReverse:shipCrossing('urs0303').map(t=>({
    ...t,id:t.id.replace('intercept-','reverse-'),actors:[{...t.actors[0],heading:-90}]
  })),
  coastal:east.filter(fixed),
  coastalTurn:west.filter(fixed),
  coastalDiscarded:discarded,
  coastalDeploy:discarded.map(r=>({
    ...r,id:r.id.replace('xrb2308','xrb2309'),actors:[{...r.actors[0],id:'xrb2309'}],
  })),
  fleetEast:fleetApproach(false),
  fleetTurn:fleetApproach(true),
}

export function coastalPlan(options){
  if(!/^fire-(coast|fleet)-/.test(options.id)){
    assert.equal(options.coastal,undefined)
    assert.equal(options.entry,undefined)
    assert.equal(options.submerged,undefined)
    return
  }
  const {id,actors,probe,kind,field,start,cap,health}=options
  const expected=Object.values(coastalFamilies).flat().find(r=>r.id===id)
  assert(expected,'unknown coastal emplacement')
  assert.equal(actors.length,1)
  if(options.ground){
    const {id:key,x,z,dx,dz,heading}=actors[0]
    const actual={id,actors:[{id:key,x,z,dx,dz,heading}],probe,kind,field,start,cap,health}
    if(expected.air)Object.assign(actual,{air:options.air,seed:options.seed})
    assert.deepEqual(actual,expected)
  }else assert.deepEqual(options,expected)
  if(expected.air)return {coastal:true,seed:expected.seed,ground:targetRoute('uea0107',10)}
  if(id.startsWith('fire-fleet-')){
    const actor=fleet.find(s=>s.id===actors[0].id)
    const c=Buffer.from(sha256('3840/'+actor.id),'hex')[2]
    const order=start+2+(id.startsWith('fire-fleet-turn-')?c%17:0)
    return {coastal:true,submerged:actor.layer==='Sub',ground:targetRoute('uab0103',order)}
  }
  const entry=actors[0].id==='xrb2309'?{entry:'xrb2308'}:{}
  return {coastal:true,...entry,ground:targetRoute('uab0103',start===8?10:37)}
}

// The original entity has no lifetime guarantee beyond the spawn tick.
export const followDeployment=`
        local previous=row.id
        row.actor=nil
        WaitTicks(1)
        for _,unit in ipairs(GetArmyBrain(1):GetListOfUnits(categories.ALLUNITS,false,false)) do
            if not unit:BeenDestroyed() and unit:GetUnitId()==row.key then
                local x,y,z=unit:GetPositionXYZ()
                if x==row.x and z==row.z then
                    assert(not row.actor,'ambiguous deployment')
                    row.actor=unit
                end
            end
        end
        assert(row.actor,'missing deployment')
        row.id=row.actor:GetEntityId()
        row.actor:SetFireState('1')
        local x,y,z=row.actor:GetPositionXYZ()
        mark('handoff',previous,row.id,row.actor:GetUnitId(),row.actor:GetArmy(),x,y,z,row.actor:GetCurrentLayer(),row.actor:GetHealth())`
