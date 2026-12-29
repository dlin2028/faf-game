import assert from 'node:assert/strict'

const routes=[
  ['uab3202','uas0305',64,'pause'],
  ['xsb3102','xsb3202',104,'pause'],
  ['uab3202','uas0305',144,'retry'],
  ['xsb3102','xsb3202',184,'retry'],
]
const groups=['mixed','uab3202','xsb3102','receiver']

export const sonarCases=groups.flatMap(group=>[false,true].map(probe=>({
  id:'sonar-'+group+'-'+(probe?'p':'a'),kind:'sonar',field:'beach',group,probe,
})))

export function sonar({field,group,probe}) {
  assert.equal(field,'beach')
  assert(groups.includes(group))
  assert.equal(typeof probe,'boolean')
  const sites=group==='receiver' ? [['xsb3202','-',104,'idle']] :
    routes.filter(([source])=>group==='mixed'||group===source)
  const orders=[]
  for(const [tick,op,choice] of [[12,'upgrade'],[37,'pause','pause'],[48,'cancel','retry'],
      [62,'resume','pause'],[83,'upgrade','retry']]) {
    for(const [,target,x,role] of sites) {
      if(role==='idle' || (choice && role!==choice))continue
      orders.push([tick,x,op,target])
    }
  }
  const plan={kind:'sonar',field,group,sites,orders,probe,cap:group==='receiver'?100:960}
  return {plan,script:script(plan)}
}

const instruments={
  urb3102:{target:'urb3202',field:'beach',y:12,z:192,layer:'Water',intel:'Sonar',slots:[25,24]},
  urb3201:{target:'urb3104',field:'flat',y:16,z:112,layer:'Land',intel:'Radar',slots:[11,11]},
}

export const sensorCases=Object.entries(instruments).flatMap(([group,{field}])=>[false,true].map(probe=>({
  id:'sensors-'+group+'-'+(probe?'p':'a'),kind:'sonar',sensors:true,group,field,probe,
})))

export function sensors({group,field,probe}) {
  assert(Object.hasOwn(instruments,group))
  const {target,y,z,layer,intel,slots}=instruments[group]
  assert.equal(field,instruments[group].field)
  assert.equal(typeof probe,'boolean')
  const sites=[[group,target,64,'pause'],[group,target,112,'retry'],[group,'-',160,'idle']]
  const orders=[
    [12,64,'upgrade',target],[12,112,'upgrade',target],
    [37,64,'pause',target],[37,112,'pause',target],
    [52,64,'resume',target],[52,112,'clear',target],
    [62,160,'off','-'],[83,112,'upgrade',target],[126,160,'on','-'],
  ]
  const plan={kind:'sonar',sensors:true,field,group,sites,orders,probe,cap:1600,
    y,z,layer,intel,limits:{[group]:slots[0],[target]:slots[1]}}
  return {plan,script:script(plan)}
}

const defaults={uab3202:15,uas0305:16,xsb3102:5,xsb3202:5}
const probeCode=(limits,intel)=>`
local last={${Object.entries(limits).map(([key,n])=>key+'='+n).join(',')}}
local function watch(u,id,key,progress,focus,fraction)
    local up=u:IsUnitState('Upgrading')
    local a=up and u.AnimatorUpgradeManip
    local status,time,duration,seek,rate='absent',-1,-1,-1,-1
    if a then
        local ok,seconds,length,fractionNow,speed=pcall(function()
            return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
        end)
        if ok then
            status,time,duration,seek,rate='ready',seconds,length,fractionNow,speed
        else
            status='unavailable'
        end
    end
    mark('work',id,key,progress,focus,fraction,u:GetBuildRate(),u:IsPaused(),up,
        u:IsBeingBuilt(),u:GetCurrentLayer())
    mark('clock',id,status,time,duration,seek,rate)
    local queue=u:GetCommandQueue()
    local first=queue[1]
    mark('queue',id,table.getn(queue),first and first.commandType or -1,
        first and first.blueprintId or '-',u:IsUnitState('Diving'),u:IsUnitState('Surfacing'))
    if not u:IsBeingBuilt() then
        mark('${intel.toLowerCase()}',id,u:IsIntelEnabled('${intel}'),u:GetIntelRadius('${intel}'))
    end
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    for slot=0,last[key] do
        local x,y,z=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,x,y,z,i,j,k)
    end
end
local function supply(b)
    mark('bank',b:GetEconomyStored('MASS'),b:GetEconomyStored('ENERGY'),
        b:GetEconomyIncome('MASS'),b:GetEconomyIncome('ENERGY'),
        b:GetEconomyUsage('MASS'),b:GetEconomyUsage('ENERGY'))
end
`

function script({sites,orders,probe,cap,limits=defaults,y=12,z=192,layer='Water',intel='Sonar',sensors=false}) {
  const eligible=Object.keys(limits).map(id=>"key=='"+id+"'").join(' or ')
  const cancel='IssueClearCommands({u})\n                IssueStop({u})'
  const place=sites.map(([source,,x])=>`    spawn('${source}',${x})`)
  const issue=orders.map(([tick,x,op,target])=>{
    const action={upgrade:`IssueUpgrade({u},'${target}')`,pause:'u:SetPaused(true)',
      resume:'u:SetPaused(false)',cancel,clear:cancel+'\n                u:SetPaused(false)',
      on:"u:SetScriptBit('RULEUTC_IntelToggle',false)",off:"u:SetScriptBit('RULEUTC_IntelToggle',true)"}[op]
    assert(action)
    return `        if t==${tick} then
            local u=owners[${x}]
            if u:BeenDestroyed() then
                mark('skip',-1,${x},'${op}','${target}')
            else
                mark('order',u:GetEntityId(),${x},'${op}','${target}')
                ${action}
            end
        end`
  })
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(stage,...)
    local line={'DIFF',tostring(GetGameTick()),stage}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(line,tostring(v))
    end
    LOG(table.concat(line,'|'))
end
local owners={}
local function spawn(key,x)
    local u=CreateUnit(key,1,x,${y},${z},0,0,0,1,'${layer}')
    owners[x]=u
    u:SetFireState('1')
    mark('spawn',u:GetEntityId(),key,1,x,${y},${z})
end
${probe?probeCode(limits,intel):''}
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    brain:GiveStorage('ENERGY',1000000)
    brain:GiveResource('ENERGY',1000000)
${place.join('\n')}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
        if t==5 or math.mod(t,20)==0 then
            brain:GiveResource('MASS',1000)
            mark('grant',1000,t==5 and 1000000 or 0)
        end
        local check=t==12 or t==37 or t==48${sensors?' or t==52':''} or t==62 or t==83 or t==126 or t==${cap-2}
${probe?'        supply(brain)\n':''}        if ${probe?'true':'check'} then
            for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
                local key=u:GetUnitId()
                if not u:BeenDestroyed() and (${eligible}) then
                    local id=u:GetEntityId()
                    local target=u:GetFocusUnit()
                    local focus,fraction=-1,-1
                    if target and not target:BeenDestroyed() then
                        focus,fraction=target:GetEntityId(),target:GetFractionComplete()
                    end
                    local progress=u:GetFractionComplete()
                    if check then mark('progress',id,key,progress,focus,fraction) end
${probe?'                    watch(u,id,key,progress,focus,fraction)\n':''}                end
            end
        end
${issue.join('\n')}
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
