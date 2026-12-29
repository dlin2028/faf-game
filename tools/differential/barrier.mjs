import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fireActor } from './fire.mjs'

// T384 keeps T325's four tested scripts independent of new hypotheses.
const batches={
  personal:['ual0301',29,92,'uel0303','ual0202','ual0303','uel0401'],
  static:['uel0101',25,115,'uab4202','uab4301','ueb4202','ueb4301'],
  stages:['uel0101',25,115,'urb4202','urb4204','urb4205','urb4206'],
  final:['uel0101',25,115,'urb4207','xsb4202','xsb4301'],
  mobile:['uel0101',25,115,'ual0307','uel0307','xsl0307'],
  air:['uel0205',24,105,'uaa0310','xea0306'],
  sea:['urs0201',70,91,'xes0205'],
  civil:['uel0304',75,130,'xac2101'],
}

function read(name){
  const file=new URL('../../spec/reference/fixtures/T306/'+name+'.tsv',import.meta.url)
  const [header,...rows]=readFileSync(file,'utf8').trimEnd().split(/\r?\n/)
  const keys=header.split('\t')
  return rows.map(row=>{
    const values=row.split('\t')
    assert.equal(values.length,keys.length,name)
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}

let stock
function inventory(){
  if(stock)return stock
  const all=read('capabilities')
  assert.equal(all.length,675)
  const active=all.filter(c=>c.shield!=='-' && c.shield)
  const expected=Object.values(batches).flatMap(b=>b.slice(3)).sort()
  assert.deepEqual(active.map(c=>c.id).sort(),expected)
  const models=new Map(read('support').map(r=>[r.id,r]))
  const fields=Map.groupBy(read('behaviors'),r=>r.id)
  return stock=new Map(active.map(r=>{
    const stats=Object.fromEntries(fields.get(r.id).filter(b=>['def','shield'].includes(b.group))
      .flatMap(b=>b.measuredFields.split(',').map(x=>x.split('='))))
    assert(r.toggles.split(',').includes('RULEUTC_ShieldToggle'))
    const {model,binding,count}=models.get(r.id)
    const hull=+stats.Health,shield=+stats.ShieldMaxHealth,size=+stats.ShieldSize
    assert(+count>0 && hull>0 && shield>0 && size>0,r.id)
    return [r.id,{model,binding,count:+count,hull,shield,size,layers:r.layers.split(',')}]
  }))
}

const pairs=Object.keys(batches).flatMap(batch=>[true,false].flatMap(enabled=>[false,true].map(probe=>({
  id:'barrier-'+batch+'-'+(enabled?'on':'off')+'-'+(probe?'p':'a'),kind:'barrier',
  batch,field:batch==='sea'?'beach':'flat',enabled,probe,
}))))
export const barrierFamilies={
  barrier:pairs,
  barrierPilot:pairs.slice(0,8),
  barrierLand:pairs.slice(8,20),
  barrierAir:pairs.slice(20,24),
  barrierSea:pairs.slice(24,28),
  barrierCivil:pairs.slice(28),
  barrierSeaRecovery:pairs.filter(p=>p.batch==='sea').map(p=>({
    ...p,id:p.id.replace('-sea-','-sea-recovery-'),recovery:true,
  })),
}

export function barrier({batch,field,enabled,probe,recovery}){
  assert(Object.hasOwn(batches,batch) && typeof enabled==='boolean' && typeof probe==='boolean')
  const air=batch==='air',sea=batch==='sea'
  assert.equal(field,sea?'beach':'flat')
  const [actor,distance,hold,...ids]=batches[batch]
  const weapon=fireActor(actor)
  assert(weapon.mounts.some(w=>w.min<=distance && distance<=w.max && w.muzzles.length))
  const layer=sea?'Water':air?'Air':'Land'
  const lanes=ids.map((id,i)=>{
    const {layers,...attrs}=inventory().get(id)
    assert(layers.includes(layer))
    const x=air?72+112*i:sea?164:batch==='civil'?160:44+64*i
    assert(distance>attrs.size/2 && x-distance>0 && x<256,id)
    return {id,...attrs,x,from:x-distance}
  })
  const max=Math.max(...weapon.mounts.map(w=>w.max))
  for(const lane of lanes)for(const other of lanes)if(lane!==other){
    assert(Math.abs(lane.from-other.x)>max,'cross-lane target')
    assert(Math.abs(lane.x-other.x)>(lane.size+other.size)/2,'overlapping shields')
  }
  const plan={kind:'barrier',batch,field,enabled,probe,actor,hold,layer,lanes,weapon,
    y:sea?12:air?25:16,z:sea?192:96,cap:400}
  if(recovery!==undefined){
    assert(sea && recovery===true,'recovery applies only to sea')
    Object.assign(plan,{recovery:true,hold:76})
  }
  return {plan,script:scenario(plan)}
}

const observer=`
local function eid(u)
    local ok,id=pcall(function() return u:GetEntityId() end)
    return ok and id or -1
end
local function pose(u,id,route)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    for _,slot in ipairs(route) do
        local a,b,c=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,a,b,c,i,j,k)
    end
end
local function hook(row,obj,side)
    if not obj or row.hooked[obj] then return end
    row.hooked[obj]=true
    local ok,bound=pcall(function()
        local original=obj.OnDamage
        if not original then return false end
        obj.OnDamage=function(self,...)
            local amount=arg[2]
            mark('impact',row.id,side,eid(arg[1]),type(amount)=='number' and amount or -1)
            return original(self,unpack(arg))
        end
        return true
    end)
    mark('hook',row.id,side,ok and bound or false)
end
local function observe(row,dome,hp,charge,on,t)
    hook(row,row.u,'hull')
    hook(row,dome,'shield')
    if t==5 or t==30 or t==59 or t==60 or t==179 or t==180 or t==181 or t==398
        or row.hp~=hp or row.charge~=charge or row.on~=on then
        pose(row.u,row.id,row.slots)
        local ok,x,y,z,w,i,j,k=pcall(function()
            local a,b,c=dome:GetPositionXYZ()
            local q=dome:GetOrientation()
            return a,b,c,q[4],q[1],q[2],q[3]
        end)
        if ok then mark('dome',row.id,x,y,z,w,i,j,k)
        else mark('unavailable',row.id,dome and 'unreadable' or 'absent') end
    end
    row.hp,row.charge,row.on=hp,charge,on
end
local serial=0
local function bind(actor,index,route)
    local id=actor:GetEntityId()
    local gun=actor:GetWeapon(index)
    local fire=gun and gun.CreateProjectileForWeapon
    mark('mount',id,index,fire and true or false)
    if not fire then return end
    gun.CreateProjectileForWeapon=function(self,selector,...)
        serial=serial+1
        local n=serial
        mark('launch',id,n,index,tostring(selector),eid(self:GetCurrentTarget()))
        pose(actor,id,route)
        local function result(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                local x,y,z=p:GetPositionXYZ()
                local q=p:GetOrientation()
                local a,b,c=p:GetVelocity()
                mark('birth',id,n,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],a,b,c)
            else
                mark('no-shot',id,n)
            end
            return unpack(arg)
        end
        return result(fire(self,selector,unpack(arg)))
    end
end
`

function scenario({actor,hold,layer,lanes,weapon,y,z,cap,enabled,probe}){
  const data=lanes.map(({id,x,from})=>"        {key='"+id+"',x="+x+",from="+from+"},").join('\n')
  const air=layer==='Air',sea=layer==='Water'
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    if GetGameTick()>=${cap-1} and kind~='end' then return end
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
local function place(key,army,x,y,z,layer,state)
    local ok,u=pcall(function() return CreateUnit(key,army,x,y,z,0,0,0,1,layer) end)
    if not ok or not u then
        mark('blocked',-1,key,army,x,y,z)
        return nil
    end
    u:SetFireState(state)
    mark('spawn',u:GetEntityId(),key,army,x,y,z)
    return u
end
${probe?observer:''}
local function run()
    WaitTicks(5)
    local b=GetArmyBrain(2)
    b:GiveStorage('ENERGY',1000000)
    b:GiveResource('ENERGY',1000000)
    mark('grant',1000000)
    local lanes={
${data}
    }
    for _,r in ipairs(lanes) do
        r.u=place(r.key,2,r.x,${y},${z},'${layer}','1')
        if r.u then
            r.id=r.u:GetEntityId()${probe?`
            r.hooked={}
            r.slots={}
            for s=0,r.u:GetBoneCount()-1 do table.insert(r.slots,s) end
            mark('slots',r.id,table.getn(r.slots))`:''}
        end
    end
    local toggle='RULEUTC_ShieldToggle'
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==60 then place('urb3101',1,128,16,112,'Land','1') end
        for _,r in ipairs(lanes) do
            local u=r.u
            if u and not u:BeenDestroyed() then
                if t==30 or t==180 then
                    local bit=t==180 or ${enabled}
                    mark('toggle',r.id,bit)
                    u:SetScriptBit(toggle,bit)${air?`
                elseif t==58 then
                    mark('move',r.id,r.x,25,116)
                    IssueMove({u},{r.x,25,116})`:''}
                end
            end
            if t==60 then
                r.actor=place('${actor}',1,r.from,${sea?12:16},${z},'${sea?'Water':'Land'}','2')${probe?`
                if r.actor then
                    local n=r.actor:GetWeaponCount()
                    mark('weapons',r.actor:GetEntityId(),n)
                    for i=1,n do bind(r.actor,i,{${weapon.route.join(',')}}) end
                end`:''}
            elseif t==${hold} and r.actor and not r.actor:BeenDestroyed() then
                mark('hold',r.actor:GetEntityId())
                r.actor:SetFireState('1')
            end
            if u then
                if u:BeenDestroyed() or u.Dead then
                    mark('gone',r.id)
                    r.u=nil
                else
                    local d=u.MyShield
                    local hp=u:GetHealth()
                    local charge=d and d:GetHealth() or -1
                    local on=u:ShieldIsOn() or false
                    mark('status',r.id,hp,charge,on,u:GetScriptBit(toggle),u:GetResourceConsumed())${probe?'\n                    observe(r,d,hp,charge,on,t)':''}
                end
            end
        end
        mark('bank',b:GetEconomyStored('ENERGY'),b:GetEconomyIncome('ENERGY'),b:GetEconomyRequested('ENERGY'),b:GetEconomyUsage('ENERGY'))
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
