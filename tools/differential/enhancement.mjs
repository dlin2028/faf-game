import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ledger=new URL('../../spec/reference/fixtures/T306/enhancements.tsv',import.meta.url)
const declarations=readFileSync(ledger,'utf8').trimEnd().split(/\r?\n/).slice(1).map(r=>r.split('\t'))
const actor='uel0301', item='SensorRangeEnhancer', undo=item+'Remove'
export const enhancementCases=[true,false].flatMap(enabled=>[false,true].map(probe=>({
  id:'enhancement-'+(enabled?'retry':'idle')+'-'+(probe?'p':'a'),
  kind:'enhancement',field:'flat',enabled,probe,
})))

export function enhancement({field,enabled,probe}) {
  assert.equal(field,'flat')
  assert.equal(typeof enabled,'boolean')
  assert.equal(typeof probe,'boolean')
  for(const [name,parent,remove] of [[item,'-','0'],[undo,item,'1']]) {
    const matches=declarations.filter(([id,key])=>id===actor && key===name)
    assert.equal(matches.length,1)
    assert.deepEqual(matches[0].slice(2,5),['LCH',parent,remove])
  }
  const start=15,clear=100,retry=130,remove=740
  const orders=enabled ? [[start,'issue',item],[clear,'clear'],[clear,'stop'],
    [retry,'issue',item],[remove,'issue',undo]] : []
  const plan={kind:'enhancement',field,probe,enabled,actor,item,undo,slot:'LCH',
    base:26,effect:45,omniBase:16,omniEffect:80,start,clear,retry,remove,orders,
    spawns:[[actor,100,96],['urb1301',48,96],['urb1302',48,72],['urb1302',48,120]],
    cap:enabled?800:120}
  return {plan,script:script(plan)}
}

const observe=`    local brain=GetArmyBrain(1)
    local function listen(name)
        local original=actor[name]
        if not original then return end
        actor[name]=function(self,...)
            local work=arg[1]
            if work==nil then work='-' elseif type(work)~='string' then work=type(work) end
            mark('event',id,name,work)
            return original(self,unpack(arg))
        end
    end
    listen('OnWorkBegin')
    listen('OnWorkFail')
    listen('CreateEnhancement')
    local function sample()
        mark('work',id,actor:GetWorkProgress(),not not actor:HasEnhancement('${item}'),
            actor:GetIntelRadius('Vision'),actor:GetIntelRadius('Omni'))
        mark('supply',id,brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
            brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
    end
`

function script({spawns,probe,orders,cap}) {
  const place=spawns.map(([unit,x,z],i)=>
    `    ${i===0?'local actor=':''}place('${unit}',${x},${z})`)
  const issue=orders.map(([tick,op,name])=>{
    const call=op==='issue' ? `IssueScript({actor},{TaskName='EnhanceTask',Enhancement='${name}'})` :
      op==='clear'?'IssueClearCommands({actor})':'IssueStop({actor})'
    return `        if t==${tick} then
            mark('${op}',id${name?",'"+name+"'":''})
            ${call}
        end`
  })
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local row={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(row,tostring(v))
    end
    LOG(table.concat(row,'|'))
end
local function place(key,x,z)
    local unit=CreateUnit(key,1,x,16,z,0,0,0,1,'Land')
    unit:SetFireState('1')
    mark('spawn',unit:GetEntityId(),key,1,x,16,z)
    return unit
end
local function run()
    WaitTicks(5)
${place.join('\n')}
    local id=actor:GetEntityId()
${probe?observe:''}    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
${probe?'        sample()\n':''}${issue.join('\n')}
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
