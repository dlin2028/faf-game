import assert from 'node:assert/strict'
import { table } from './tables.mjs'
import { targetRoute } from './ground-targets.mjs'

const input=name=>table(new URL('../../spec/reference/fixtures/T306/'+name+'.tsv',import.meta.url))
const caps=new Map(input('capabilities').map(r=>[r.id,r]))
const bombs=input('weapons').filter(r=>{
  const c=caps.get(r.id)
  return c.variant==='base'&&c.motion==='RULEUMT_Air'&&r.category==='Bomb'&&r.hasProjectile==='1'
})
assert.equal(new Set(bombs.map(r=>r.id)).size,bombs.length)
const pilot=['uea0103','ura0103','dea0202','uaa0304']
const pair=id=>[false,true].map(probe=>({
  id:'fire-strike-'+id+'-'+(probe?'p':'a'),kind:'fire',field:'flat',probe,seed:450,
  actors:[{id,x:64,z:96,dx:40,dz:0,heading:90}],
  start:8,cap:400,health:[9,20,40,60,80,100,150,200,250,300,350,398]
}))
const naval=Map.groupBy(input('weapons').filter(r=>{
  const c=caps.get(r.id)
  return c.variant==='base'&&c.motion==='RULEUMT_Air'&&r.category==='Anti Navy'&&r.hasProjectile==='1'
}),r=>r.id)

function seaPair(id){
  const distance=id==='uaa0310'?40:24
  return pair(id).map(r=>({...r,id:r.id.replace('strike-','strike-sea-'),seed:451,field:'beach',
    actors:[{id,x:104-distance,z:192,dx:distance,dz:0,heading:90}]}))
}
export const strikeFamilies={
  strikeSea:[...naval.keys()].sort().flatMap(seaPair),
  strikePilot:pilot.flatMap(pair),
  strikeRest:bombs.map(r=>r.id).filter(id=>!pilot.includes(id)).sort().flatMap(pair)
}

export function strikePlan(options){
  if(!options.id?.startsWith('fire-strike-')){
    assert.equal(options.strike,undefined)
    return
  }
  const expected=Object.values(strikeFamilies).flat().find(r=>r.id===options.id)
  assert(expected,'unknown strike plan')
  if(options.strike){
    const {actors:[actor],probe,kind,field,seed,start,cap,health}=options
    const {id,x,z,dx,dz,heading}=actor
    assert.equal(options.actors.length,1)
    assert.deepEqual({id:options.id,actors:[{id,x,z,dx,dz,heading}],probe,kind,field,seed,start,cap,health},expected)
  }else assert.deepEqual(options,expected)
  if(expected.seed===451){
    const id=expected.actors[0].id
    const weapons=naval.get(id).map(r=>({index:+r.index0+1,label:r.label}))
    return {seed:451,ground:targetRoute('uab0103',10),
      strike:{...weapons[0],weapons,water:true,auto:id==='uaa0310'}}
  }
  const {index0,label}=bombs.find(r=>r.id===expected.actors[0].id)
  return {strike:{index:+index0+1,label},seed:expected.seed,ground:targetRoute('uab0101',10)}
}

export const rackObserver=`
local outer=0
local function observeRack(row,index,gun)
    local ok,label=pcall(function() return gun:GetBlueprint().Label end)
    local release=gun and gun.CreateProjectileAtMuzzle
    mark('rack',row.id,index,ok and label or '-',release and true or false)
    if not release then return end
    gun.CreateProjectileAtMuzzle=function(self,selector,...)
        if GetGameTick()>=399 then return release(self,selector,unpack(arg)) end
        outer=outer+1
        local n=outer
        local target=self:GetCurrentTarget()
        local found,p=pcall(function() return self:GetCurrentTargetPos() end)
        local previous=row.outer
        row.outer=n
        mark('release',n,row.id,index,type(selector),tostring(selector),
            target and target:GetEntityId() or -1,
            found and p and p[1] or '-',found and p and p[2] or '-',found and p and p[3] or '-')
        local function result(...)
            mark('closed',n,row.id,index)
            row.outer=previous
            return unpack(arg)
        end
        return result(release(self,selector,unpack(arg)))
    end
end`

export const flightObserver=`
            local plane=row.actor
            if plane:BeenDestroyed() then
                mark('lost',row.id)
            else
                local a,b,c=plane:GetPositionXYZ()
                local q=plane:GetOrientation()
                local i,j,k=plane:GetVelocity()
                mark('flight',row.id,plane:GetCurrentLayer(),a,b,c,q[4],q[1],q[2],q[3],i,j,k)
            end`
