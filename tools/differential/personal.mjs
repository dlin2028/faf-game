import assert from 'node:assert/strict'
import { table } from './tables.mjs'

const read=file=>table(new URL('../../spec/reference/fixtures/'+file+'.tsv',import.meta.url))
const inputs=read('T494/shield-inputs')
const actors=read('T306/capabilities').filter(r=>r.variant==='base'&&r.enhancements.split(',').includes('Shield'))
const items=read('T306/enhancements')
const paths=read('T494/shield-rest')
const item='Shield',undo='ShieldRemove'

export const personalShields=inputs.flatMap(({id:actor})=>[true,false].flatMap(enabled=>
  [false,true].map(probe=>({
    id:'personal-494-'+actor+'-'+(enabled?'retry':'idle')+'-'+(probe?'p':'a'),
    kind:'personal',field:'flat',actor,enabled,probe
  }))))

export function personal({id,kind,field,actor,enabled,probe}) {
  const request={id,kind,field,actor,enabled,probe}
  assert.deepEqual(request,personalShields.find(r=>r.id===id))
  assert.deepEqual(actors.map(r=>r.id).sort(),inputs.map(r=>r.id).sort())
  const unit=inputs.find(r=>r.id===actor)
  assert.equal(actors.find(r=>r.id===actor).buildRate,unit.rate)
  for(const [name,from,remove] of [[item,'-','0'],[undo,item,'1']]) {
    const [entry,...rest]=items.filter(r=>r.id===actor&&r.name===name)
    assert.deepEqual([entry.slot,entry.prerequisite,entry.removal,rest.length],['Back',from,remove,0])
  }
  const slots=paths.filter(r=>r.id===actor).map(r=>+r.slot)
  const first=200+Math.ceil(10 * unit.work / unit.rate)
  assert.deepEqual([first,first+30,first+60,first+100],
    [unit.firstHit,unit.remove,unit.secondHit,unit.cap].map(Number))
  const orders=enabled?[[15,'issue',item],[100,'clear'],[100,'stop'],[130,'issue',item],[first+30,'issue',undo]]:[]
  const plan={...request,cap:+unit.cap,seed:9821,slot:'Back',item,undo,orders,slots,
    health:+unit.hull,maximum:+unit.shield,hits:[first,first+60],damage:1000,
    spawns:[[actor,100,96],['urb1301',48,96],['urb1302',48,72],['urb1302',48,120]]}
  return {plan,script:scenario(plan)}
}

function inspect(slots) {
  return `    local brain=GetArmyBrain(1)
    local function listen(name)
        local original=actor[name]
        if not original then return end
        actor[name]=function(self,...)
            local key=arg[1]
            if key==nil then key='-' elseif type(key)~='string' then key=type(key) end
            mark('event',id,name,key)
            return original(self,unpack(arg))
        end
    end
    listen('OnWorkBegin')
    listen('OnWorkFail')
    listen('CreateEnhancement')
    local function sample()
        health('watch')
        mark('work',id,actor:GetWorkProgress(),brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
            brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
        local x,y,z=actor:GetPositionXYZ()
        local q=actor:GetOrientation()
        mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
        local a=actor.MyShield
        if a then
            local ok,ax,ay,az=pcall(function() return a:GetPositionXYZ() end)
            if ok then
                local rotated,orientation=pcall(function() return a:GetOrientation() end)
                if rotated and orientation then
                    mark('anchor',id,-1,'pose',ax,ay,az,orientation[4],orientation[1],orientation[2],orientation[3])
                else
                    mark('anchor',id,-1,'position',ax,ay,az,0,0,0,0)
                end
            else
                mark('anchor',id,-1,'unavailable',0,0,0,0,0,0,0)
            end
        else
            mark('anchor',id,-1,'absent',0,0,0,0,0,0,0)
        end
        for _,slot in ipairs({${slots.join(',')}}) do
            local px,py,pz=actor:GetPositionXYZ(slot)
            local i,j,k=actor:GetBoneDirection(slot)
            mark('point',id,slot,px,py,pz,i,j,k)
        end
    end
`
}

function scenario({spawns,hits,orders,slots,probe,damage,cap}) {
  const place=spawns.map(([key,x,z],i)=>`    ${i?'':'local actor='}place('${key}',${x},${z})`)
  const issue=orders.map(([tick,op,name])=>{
    const call=op==='issue'?`IssueScript({actor},{TaskName='EnhanceTask',Enhancement='${name}'})`:
      op==='clear'?'IssueClearCommands({actor})':'IssueStop({actor})'
    return `        if t==${tick} then
            mark('order',id,'${op}','${name??'-'}')
            ${call}
        end`
  })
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
local function place(key,x,z)
    local u=CreateUnit(key,1,x,16,z,0,0,0,1,'Land')
    u:SetFireState('1')
    mark('spawn',u:GetEntityId(),u:GetUnitId(),1,x,16,z)
    return u
end
local function run(enemy)
    WaitTicks(5)
${place.join('\n')}
    local id=actor:GetEntityId()
    local function health(when)
        local a=actor.MyShield
        mark(when=='watch' and 'vital' or 'health',id,when,actor:GetHealth(),actor:GetMaxHealth(),
            not not actor:HasEnhancement('Shield'),actor:ShieldIsOn() or false,
            a and a:IsUp() or false,a and a:GetHealth() or -1,a and a:GetMaxHealth() or -1)
    end
${probe?inspect(slots):''}    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
${probe?'        sample()\n':''}${issue.join('\n')}
        if t==${hits[0]} or t==${hits[1]} then
            health('before')
            mark('hit',id,enemy:GetEntityId(),${damage},'Normal',99,16,96)
            Damage(enemy,{99,16,96},actor,${damage},'Normal')
            health('after')
        elseif t==${hits[0]+1} or t==${hits[1]+1} then
            health('next')
        end
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    local commander={}
    for army=1,2 do
        commander[army]=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        commander[army]:SetFireState('1')
    end
    ForkThread(run,commander[2])
end
`
}
