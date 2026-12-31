import assert from 'node:assert/strict'

const teams = [
  [
    {id:'uel0106',route:[0,1,5,9,17],selector:'Arm_Right_Muzzle'},
    {id:'url0107',route:[0,5,10,12],selector:'Turret_Muzzle_01'},
    {id:'ueb1101',route:[0,1,7],selector:'Exhaust01'},
    {id:'urb3101',route:[0,1,3,8],selector:'Dish01'},
  ],[
    {id:'xsl0101',route:[0,1,4,8],selector:'Turret_Muzzle'},
    {id:'ual0105',route:[0,1]},
    {id:'uab1101',route:[0,1]},
    {id:'ueb2101',route:[0,1,2,3],selector:'Turret_Muzzle'},
  ]
]

export const injuryCases=teams.flatMap((actors,i)=>[false,true].map(probe=>({
  id:'injury-'+(i+1)+'-'+(probe?'p':'a'),kind:'injury',actors,probe,field:'flat',
  start:20,span:35,stride:3,cap:240,
})))

// Isolate the idle controller from the reference wreckage fault in T469.
export const passiveCases=[false,true].map(probe=>({
  id:'passive-474-'+(probe?'p':'a'),kind:'injury',field:'flat',probe,
  actors:[{id:'urb3103',route:[0],cell:3}],start:18,span:35,stride:4,
  cap:240,bounded:true,passive:true
}))

export function injury({actors,probe=false,field='flat',start=20,span=35,stride=3,cap=240,bounded=false,passive=false}={},extra) {
  assert.equal(typeof passive,'boolean')
  assert.equal(typeof bounded,'boolean')
  assert.equal(field,'flat')
  assert.equal(typeof probe,'boolean')
  assert(Array.isArray(actors) && actors.length>=1 && actors.length<=8)
  assert([start,span,stride,cap].every(Number.isSafeInteger))
  assert(start>5 && span>=2 && stride>=0 && start+span+(actors.length-1)*stride+1<cap-1)
  assert.equal(new Set(actors.map(a=>a.id)).size,actors.length,'duplicate injury actor')
  const ordered=actors.map(({id,route,selector,cell},i)=>{
    if(cell!==undefined)assert(Number.isSafeInteger(cell) && cell>=0 && cell<8,'invalid cell')
    if(i)assert((cell??i)>(actors[i-1].cell??i-1),'out of order cell')
    assert.match(id,/^[a-z][a-z0-9_]*$/)
    assert(Array.isArray(route) && route[0]===0 && new Set(route).size===route.length)
    assert(route.every((i,k)=>Number.isSafeInteger(i) && (!k || i>route[k-1])))
    if(selector!==undefined)assert(typeof selector==='string' && selector.length)
    return {id,route:[...route],...(selector===undefined?{}:{selector}),...(cell===undefined?{}:{cell})}
  })
  assert(start+span+(ordered.at(-1).cell??ordered.length-1)*stride+1<cap-1)
  const plan={kind:'injury',actors:ordered,probe,field,start,span,stride,cap,...(bounded?{bounded}:{}),...(passive?{passive}:{})}
  return {plan,script:scenario(plan,extra)}
}

export const injuryProbe=`
local function observe(row)
    local u,id=row.unit,row.id
    local function hook(name)
        local callback=u[name]
        if not callback then return end
        u[name]=function(self,...)
            mark('stage',id,name)
            return callback(self,unpack(arg))
        end
    end
    hook('OnDamage')
    hook('OnKilled')
    hook('CreateWreckage')
    hook('OnDestroy')
    local position=u.GetPosition
    u.GetPosition=function(self,...)
        local p=position(self,unpack(arg))
        local s=arg[1]
        if p and (type(s)=='number' or type(s)=='string') then
            mark('read',id,'position',s,p[1],p[2],p[3])
        end
        return p
    end
    local xyz=u.GetPositionXYZ
    row.xyz=xyz
    u.GetPositionXYZ=function(self,...)
        local x,y,z=xyz(self,unpack(arg))
        local s=arg[1]
        if x and (type(s)=='number' or type(s)=='string') then
            mark('read',id,'xyz',s,x,y,z)
        end
        return x,y,z
    end
end
local function sample(row)
    local u,id=row.unit,row.id
    mark('status',id,u:GetHealth(),u:GetWorkProgress(),u.Dead and true or false)
    local x,y,z=row.xyz(u)
    local q=u:GetOrientation()
    local a,b,c='-','-','-'
    local clock=u.DeathAnimManip
    if clock and clock.GetAnimationTime then
        local ok,t,r,d=pcall(function()
            return clock:GetAnimationTime(),clock:GetRate(),clock:GetAnimationDuration()
        end)
        if ok then a,b,c=t,r,d end
    end
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3],a,b,c)
    for _,s in ipairs(row.route) do
        local i,j,k=row.xyz(u,s)
        local dx,dy,dz=u:GetBoneDirection(s)
        mark('point',id,s,i,j,k,dx,dy,dz)
    end
end`

export const injuryActions=`local function result(row,phase,kind)
    local u=row.unit
    if u:BeenDestroyed() then
        mark(kind,row.id,phase,'-',true,true)
    else
        mark(kind,row.id,phase,u:GetHealth(),u.Dead and true or false,false)
    end
end
local function apply(row,source,phase)
    local u=row.unit
    if u:BeenDestroyed() or u.Dead then
        mark('skip',row.id,phase)
        return
    end
    local hp=u:GetHealth()
    local amount=phase=='injure' and math.max(1,math.floor(row.max*0.6)) or hp+1
    mark('hit',row.id,phase,source:GetEntityId(),'Normal',amount,hp)
    Damage(source,u:GetPosition(),u,amount,'Normal')
    result(row,phase,'result')
end
local function census(row)
    local x,z=row.x,row.z
    local box=Rect(x-8,z-8,x+8,z+8)
    local units=GetUnitsInRect(box) or {}
    local props=GetReclaimablesInRect(box) or {}
    mark('site',row.id,table.getn(units),table.getn(props))
end
`

function scenario({actors,probe,start,span,stride,cap,bounded,passive},extra) {
  const observe=bounded ? injuryProbe.replace("mark('stage',id,name)",
    "if GetGameTick()<="+cap+" then mark('stage',id,name) end") : injuryProbe
  const cells=actors.map(({id,route,cell},index)=>{
    const i=cell??index
    return (
    "        {key='"+id+"',x="+(64+40*(i%4))+",z="+(84+40*Math.floor(i/4))+
    ",hit="+(start+i*stride)+",route={"+route.join(',')+"}},")
  })
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end${probe?observe:''}${extra?.source??''}
${injuryActions}local function run(source)
    WaitTicks(5)
    local rows={
${cells.join('\n')}
    }
    for _,row in ipairs(rows) do
        local u=CreateUnit(row.key,1,row.x,16,row.z,0,0,0,1,'Land')
        u:SetFireState('1')
        row.unit=u
        row.id=u:GetEntityId()
        row.max=u:GetMaxHealth()
        mark('spawn',row.id,row.key,1,row.x,16,row.z,row.max)${probe?'\n        observe(row)':''}${extra?'\n        '+extra.spawn:''}
    end
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()${extra?'\n        '+extra.update:''}
        for _,row in ipairs(rows) do${passive?'':`
            local a=row.hit
            local b=a+${span}
            if t==a then apply(row,source,'injure')
            elseif t==a+1 then result(row,'injure','follow')
            elseif t==b then apply(row,source,'lethal')
            elseif t==b+1 then result(row,'lethal','follow') end`}
            if not row.gone then
                if row.unit:BeenDestroyed() then
                    row.gone=true
                    mark('gone',row.id)${probe?'\n                else sample(row)':''}
                end
            end
            if t==${cap-2} then census(row) end
        end
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    local source
    for army=1,2 do
        source=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        source:SetFireState('1')
    end
    ForkThread(run,source)
end
`
}
