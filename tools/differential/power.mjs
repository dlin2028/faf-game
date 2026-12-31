import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const groups = ['uab','ueb','urb','xsb','xab']
export const generatorCases = groups.flatMap(prefix => [false,true].map(probe => ({
  id:'power-562-'+prefix+'-'+(probe?'p':'a'),kind:'generation',field:'flat',prefix,probe,
})))

const spec = name => table(new URL('../../spec/'+name+'.tsv',import.meta.url))
function sites(prefix) {
  const capabilities=spec('reference/fixtures/T306/capabilities')
  const values=spec('reference/fixtures/T306/behaviors')
  const roster=spec('v2/attachments/roster')
  const controls=spec('v2/attachments/controls')
  return (prefix==='xab'?[1401]:[1101,1201,1301,1303]).map((n,i) => {
    const key=prefix+n
    const unit=capabilities.find(r=>r.id===key)
    assert.equal(unit.layer,'Land')
    const inputs=values.find(r=>r.id===key&&r.group==='eco').measuredFields.split(',')
    const expected=n===1401?['StorageEnergy=100000']:n===1303?
      ['ProductionPerSecondMass=16','MaintenanceConsumptionPerSecondEnergy=1500']:
      ['ProductionPerSecondEnergy='+[20,500,2500][i]]
    for (const e of expected) assert(inputs.includes(e),key+' '+e)
    const {count,scaleBits}=roster.find(r=>r.id===key)
    const rows=controls.filter(r=>r.key===key)
    assert.equal(rows.length,+count)
    const path=[],names=[]
    for (const [slot,r] of rows.entries()) {
      assert.equal(+r.slot,slot)
      assert(+r.parent<slot && +r.parent>=(slot===0?-1:0))
      const name=r.selector==='-' ? (slot===0 ? key.toUpperCase() : null) : r.selector
      if (name) {
        assert.match(name,/^[A-Za-z0-9_]+$/)
        names.push({slot,name})
      }
      if (key==='urb1301' && slot>0 && slot<=36) {
        assert.match(r.selector,/^BlinkyLight[0-9]+$/)
        continue
      }
      path.push({slot,name,parent:+r.parent})
    }
    assert(path.every(r=>r.parent===-1 || path.some(a=>a.slot===r.parent)))
    return {key,x:n===1401?112:48*(i+1),fab:n===1303,expected,scaleBits,path,names}
  })
}

export function generatePower(request) {
  assert.deepEqual(request,generatorCases.find(r=>r.id===request.id))
  const plan={...request,sites:sites(request.prefix),cap:250,seed:9821}
  return {plan,script:scenario(plan)}
}

const observer=`
local motions={}
local function point(u,slot,reason)
    local x,y,z=u:GetPositionXYZ(slot)
    local a,b,c=u:GetBoneDirection(slot)
    mark('point',u:GetEntityId(),slot,reason,x,y,z,a,b,c)
end
local function parameter(x)
    if type(x)=='number' or type(x)=='string' or type(x)=='boolean' then return x end
    return type(x)
end
local function watch(key)
    local make=_G[key]
    _G[key]=function(u,bone,...)
        local site=u and u.GetUnitId and byKey[u:GetUnitId()]
        if not site then return make(u,bone,unpack(arg)) end
        local id=u:GetEntityId()
        local slot=site.named[bone]
        if type(bone)=='number' then slot=bone end
        mark('request',id,key,type(bone),parameter(bone),slot or -1)
        if slot and slot>=0 then point(u,slot,key) end
        if key=='CreateRotator' or key=='CreateSlider' then
            mark('control',id,key,slot or -1,parameter(arg[1]),parameter(arg[2]),
                parameter(arg[3]),parameter(arg[4]),parameter(arg[5]),parameter(arg[6]))
        end
        local function result(...)
            if key=='CreateRotator' and arg[1] then
                table.insert(motions,{id,slot or -1,arg[1]})
            end
            return unpack(arg)
        end
        return result(make(u,bone,unpack(arg)))
    end
end
for _,key in ipairs({'CreateRotator','CreateSlider','CreateAttachedEmitter','CreateEmitterAtBone'}) do
    watch(key)
end
local function listen(u,key)
    local previous=u[key]
    if not previous then return end
    u[key]=function(self,...)
        mark('callback',self:GetEntityId(),key)
        return previous(self,unpack(arg))
    end
end
local function observe(site)
    local u=site.unit
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',u:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3])
    for _,slot in ipairs(site.slots) do point(u,slot,'poll') end
    for i,row in ipairs(motions) do
        if row[1]==u:GetEntityId() then
            local ok,angle=pcall(function() return row[3]:GetCurrentAngle() end)
            if ok and type(angle)=='number' then
                mark('angle',row[1],row[2],i,angle)
            else
                mark('angle',row[1],row[2],i,'-')
            end
        end
    end
end
`

function scenario({sites,probe,cap}) {
  const lineup=sites.map(({key,x,fab,path,names})=>{
    const slots=path.map(r=>r.slot)
    const named=(probe?names:path.filter(r=>r.name)).map(r=>r.name+'='+r.slot)
    return `    {key='${key}',x=${x},fab=${fab},slots={${slots}},named={${named}}},`
  }).join('\n')
  return `local function mark(kind,...)
    local row={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local sites={
${lineup}
}
local byKey={}
for _,s in ipairs(sites) do byKey[s.key]=s end
${probe?observer:''}local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local toggle='RULEUTC_ProductionToggle'
local function rate(u,key)
    if u[key] then return u[key](u) end
    return '-'
end
local function run()
    WaitTicks(5)
    local fab
    for _,site in ipairs(sites) do
        local u=CreateUnit(site.key,1,site.x,16,104,0,0,0,1,'Land')
        site.unit=u
        if site.fab then fab=u end
        mark('spawn',u:GetEntityId(),u:GetUnitId(),site.x,16,104)${probe?`
        for _,key in ipairs({'OnProductionPaused','OnProductionUnpaused','OnConsumptionActive','OnConsumptionInActive','OnExcessEnergy','OnNoExcessEnergy'}) do
            listen(u,key)
        end`:''}
    end
    local brain=GetArmyBrain(1)
    local function sample(when)
        for _,kind in ipairs({'ENERGY','MASS'}) do
            mark('balance',when,kind,brain:GetEconomyStored(kind),brain:GetEconomyStoredRatio(kind),
                brain:GetEconomyIncome(kind),brain:GetEconomyUsage(kind),brain:GetEconomyRequested(kind))
        end
    end
    local function reset(kind,added)
        local total=brain:GetEconomyStored(kind)
        local taken=brain:TakeResource(kind,total)
        brain:GiveResource(kind,added)
        mark('adjust',kind,total,added,taken or -1)
    end
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        sample('before')
        if t==12 or t==32 or t==180 or t==125 then
            if t~=125 then reset('ENERGY',t==32 and 20000 or 0) end
            reset('MASS',t==32 and 2000 or 0)
            sample('after')
        elseif fab and (t==40 or t==110) then
            fab:SetScriptBit(toggle,t==40)
            mark('toggle',fab:GetEntityId(),t==40)
            sample('after')
        end
        for _,site in ipairs(sites) do
            local u=site.unit
            local bit='-'
            if site.fab then bit=u:GetScriptBit(toggle) end
            mark('status',u:GetEntityId(),u:GetCurrentLayer(),u:GetFractionComplete(),u:GetResourceConsumed(),
                rate(u,'GetProductionPerSecondEnergy'),rate(u,'GetProductionPerSecondMass'),
                rate(u,'GetConsumptionPerSecondEnergy'),bit)${probe?'\n            observe(site)':''}
        end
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
