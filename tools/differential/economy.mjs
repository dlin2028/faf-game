import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const spec=file=>table(new URL('../../spec/'+file+'.tsv',import.meta.url))
const prefixes=['uab','ueb','urb','xsb']
const changes=[[12,0,0],[32,3000,150],[52,20000,2000],[92,6000,300],[132,0,0]]
const effects=[[14],[1],[4,3,2,1],[7,8,9]]
const columns=['ProductionPerSecondEnergy','StorageEnergy','StorageMass']
const expected=[100,10000,500]
const anchors=[[1,2],[2],[1],[1]]

export const economyStores=prefixes.flatMap(prefix=>[false,true].map(probe=>({
  id:'economy-491-'+prefix+'-'+(probe?'p':'a'),kind:'economy',field:'flat',prefix,probe
})))

function sites(prefix) {
  const faction=prefixes.indexOf(prefix)
  const roster=spec('v2/attachments/roster')
  const controls=spec('v2/attachments/controls')
  const capabilities=spec('reference/fixtures/T306/capabilities')
  const behaviors=spec('reference/fixtures/T306/behaviors')
  return [1102,1105,1106].map((number,i)=>{
    const id=prefix+number
    const actor=capabilities.find(r=>r.id===id)
    const field=columns[i]
    assert.equal(actor.layer,'Land')
    assert(actor.economy.split(',').includes(field))
    const values=behaviors.find(r=>r.id===id&&r.group==='eco').measuredFields
    const value=+Object.fromEntries(values.split(',').map(v=>v.split('=')))[field]
    assert.equal(value,expected[i])
    const {count,base,provider}=roster.find(r=>r.id===id)
    const path=controls.filter(r=>r.key===base)
    assert.equal(path.length,+count)
    const named=[effects[faction],anchors[faction],[1]][i].map(slot=>{
      const {selector,parent}=path[slot]
      assert.match(selector,/^[a-zA-Z0-9_]+$/)
      assert.equal(+path[slot].slot,slot)
      assert.equal(+parent,slot===14?13:0)
      return {slot,selector}
    })
    return {id,x:(i+1)*56,field,value,provider,count:+count,named}
  })
}

export function economy({id,kind,field,prefix,probe}) {
  const request={id,kind,field,prefix,probe}
  assert.deepEqual(request,economyStores.find(r=>r.id===id))
  const plan={...request,sites:sites(prefix),changes,cap:200,seed:9821}
  return {plan,script:scenario(plan)}
}

const observe=`
local function observe(u,id,count,names)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    local a=u.PermOpenAnimManipulator or u.LoopAnimation
    if a then
        local ok,time,length,phase,rate=pcall(function()
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        if ok then
            mark('clock',id,'active',time,length,phase,rate)
        else
            mark('clock',id,'unavailable',-1,-1,-1,-1)
        end
    else
        mark('clock',id,'absent',-1,-1,-1,-1)
    end
    for slot=0,count-1 do
        local px,py,pz=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,px,py,pz,i,j,k)
    end
    for _,item in ipairs(names) do
        local px,py,pz=u:GetPositionXYZ(item[2])
        mark('named',id,item[1],item[2],px,py,pz)
    end
end
`

function scenario({sites,changes,cap,probe}) {
  const create=sites.map(({id,x,count,named})=>{
    const slots=named.map(({slot,selector})=>`{${slot},'${selector}'}`)
    return `    add('${id}',${x},${count},{${slots}})`
  }).join('\n')
  const fills=changes.map(([tick,energy,mass])=>`[${tick}]={${energy},${mass}}`).join(',')
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(stage,...)
    local row={'DIFF',tostring(GetGameTick()),stage}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
${probe?observe:''}
local function run()
    WaitTicks(5)
    local actors={}
    local function add(key,x,count,names)
        local u=CreateUnit(key,1,x,16,104,0,0,0,1,'Land')
        table.insert(actors,{u,count,names})
        mark('spawn',u:GetEntityId(),u:GetUnitId(),x,16,104)
    end
${create}
    local b=actors[1][1]:GetAIBrain()
    local changes={${fills}}
    local kinds={'ENERGY','MASS'}
    local function sample(when)
        for _,key in ipairs(kinds) do
            mark('balance',when,key,b:GetEconomyStored(key),b:GetEconomyStoredRatio(key),
                b:GetEconomyIncome(key),b:GetEconomyUsage(key),b:GetEconomyRequested(key))
        end
    end
    while GetGameTick()<${cap-1} do
        sample('before')
        local amounts=changes[GetGameTick()]
        if amounts then
            for i,key in ipairs(kinds) do
                local total=b:GetEconomyStored(key)
                local taken=b:TakeResource(key,total)
                b:GiveResource(key,amounts[i])
                mark('adjust',key,total,amounts[i],taken or -1)
            end
            sample('after')
        end
        for _,row in ipairs(actors) do
            local u=row[1]
            local id=u:GetEntityId()
            mark('status',id,u:GetCurrentLayer(),u:GetFractionComplete())${probe?`
            observe(u,id,row[2],row[3])`:''}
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
