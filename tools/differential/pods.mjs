import assert from 'node:assert/strict'
import { matchSeed } from './actor-lab.mjs'
import { table } from './tables.mjs'

const spec=path=>table(new URL('../../spec/'+path+'.tsv',import.meta.url))
const models=new Map(spec('v2/attachments/roster').map(r=>[r.id,r]))
const controls=Map.groupBy(spec('v2/attachments/controls'),r=>r.key)
const bindings=Map.groupBy(spec('v2/attachments/bindings'),r=>r.id)
const owners={
  uel0301_engineer:{child:'uea0003',sockets:[19]},
  xeb0104:{child:'xea3204',sockets:[5],helper:'uel0105'},
  xeb0204:{child:'xea3204',sockets:[5,6],helper:'uel0105'},
  uel0001:{child:'uea0001',sockets:[20],item:'LeftPod'}
}

function route(id,sockets=[]){
  const {model,scaleBits}=models.get(id)
  const key=model.split('/')[2]
  const rows=controls.get(key)
  const emit=bindings.get(id).filter(r=>r.operation==='build-emission'&&r.status==='hit').map(r=>+r.slot)
  const chain=[]
  function visit(slot){
    const path=[]
    for(let n=slot;n!==-1;){
      const r=rows.find(c=>+c.slot===n)
      assert(r&&!path.includes(n),id+' bad pod path '+n)
      path.unshift(n)
      n=+r.parent
    }
    assert.equal(path[0],0)
    for(const n of path)if(!chain.some(c=>c.slot===n)){
      const {selector,XYZ_WXYZ}=rows.find(r=>+r.slot===n)
      chain.push({slot:n,selector,path:path.slice(0,path.indexOf(n)+1),local:XYZ_WXYZ})
    }
  }
  for(const slot of [0,...sockets,...emit])visit(slot)
  return {key,scaleBits,sockets,emit,chain}
}

const pair=owner=>[false,true].map(probe=>({
  id:'pods-419-'+owner.replaceAll('_','-')+'-'+(probe?'p':'a'),kind:'pods',field:'flat',owner,probe
}))
const seeded=seeds=>seeds.flatMap(seed=>pair('xeb0104').map(job=>({
  ...job,id:'pods-589-xeb0104-'+seed+'-'+(job.probe?'p':'a'),loss:true,bands:true,matchSeed:seed
})))
export const podFamilies={
  podSeeds:seeded([9822,9823,9824]),
  podPilot:['uel0301_engineer','xeb0104'].flatMap(pair),
  podOwners:['uel0001','xeb0204'].flatMap(pair),
  podAirborne:pair('xeb0104').map(j=>({...j,id:j.id.replace('419-','576-'),loss:true,bands:true,repeat:true,airborne:true})),
  podRepeat:pair('xeb0104').map(j=>({...j,id:j.id.replace('419-','575-'),loss:true,bands:true,repeat:true})),
  podBands:pair('xeb0104').map(j=>({...j,id:j.id.replace('419-','572-'),loss:true,bands:true})),
  podReplacement:pair('xeb0104').map(j=>({...j,id:j.id.replace('0104-','0104-replace-'),loss:true}))
}

export function pods(options){
  const {id,field,owner,probe,loss=false,bands=false,repeat=false,airborne=false}=options
  if (id?.startsWith('pods-589-') || options.matchSeed!==undefined){
    assert.equal(options.matchSeed,matchSeed(id))
    assert.deepEqual(options,seeded([options.matchSeed])[+probe])
  }
  assert.equal(field,'flat')
  assert.equal(typeof probe,'boolean')
  assert.equal(typeof loss,'boolean')
  assert(Object.hasOwn(owners,owner))
  const {child,sockets,helper,item}=owners[owner]
  const target='ueb1201',worker=helper??owner
  const spawns=[[owner,96,96],[target,104,96]]
  const paths={[owner]:route(owner,sockets),[child]:route(child)}
  if(helper){
    spawns.push([helper,108,96])
    paths[helper]=route(helper)
  }
  const plan={kind:'pods',field,owner,worker,child,probe,target,spawns,paths,
    start:80,clear:100,resume:140,cap:500}
  if(item){
    assert(spec('reference/fixtures/T306/enhancements').some(r=>r.id===owner&&r.name===item&&
      r.slot==='Back'&&r.prerequisite==='-'&&r.removal==='0'))
    Object.assign(plan,{item,issue:15,start:500,clear:540,resume:620,cap:1000})
  }
  assert(typeof bands==='boolean'&&(!bands||loss))
  assert(typeof repeat==='boolean'&&(!repeat||bands))
  assert(typeof airborne==='boolean'&&(!airborne||repeat))
  if(loss){
    assert.equal(owner,'xeb0104')
    if(bands) {
      Object.assign(plan,{hit:110,cap:900,amounts:[6,12,13,12,8]})
      if(repeat)plan.again=372
      if(airborne)plan.third=632
    } else Object.assign(plan,{hit:110,damage:100,cap:900})
  }
  if (options.matchSeed!==undefined)plan.matchSeed=options.matchSeed
  return {plan,script:scenario(plan)}
}


function bandDamage({hit,again,third,amounts,probe}){
  const begin=[hit,again,third].filter(Boolean)
  const ready=begin.map(t=>'t=='+t).join(' or ')
  const active=begin.map(t=>'t>='+t+' and t<'+(t+amounts.length)).join(' or ')
  const first=begin.slice(1).reduce((previous,t)=>'(t>='+t+' and '+t+' or '+previous+')',hit)
  const hook=probe?`
                local function wrap(name)
                    local old=victim[name]
                    if not old then return end
                    victim[name]=function(self,...)
                        if open then
                            if name=='OnHealthChanged' then
                                mark('band',victimId,arg[1],arg[2])
                            elseif name=='OnKilled' then
                                mark('killed',victimId)
                            else
                                mark('callback',victimId,name)
                            end
                        end
                        return old(self,unpack(arg))
                    end
                end
                wrap('OnDamage')
                wrap('OnHealthChanged')
                wrap('CreateDamageEffects')
                wrap('OnKilled')
                local sourceUnit=victim
                local parent={-1,0,0,0,2,1,3,4}
                local function visit(unit,chosen,slot)
                    local up=parent[slot+1]
                    if up>=0 then visit(unit,chosen,up) end
                    local x,y,z=unit:GetPositionXYZ(slot)
                    local a,b,c=unit:GetBoneDirection(slot)
                    mark('effect-point',victimId,chosen,slot,x,y,z,a,b,c)
                end
                local attach=CreateAttachedEmitter
                _G.CreateAttachedEmitter=function(unit,slot,...)
                    if open and unit==sourceUnit then
                        mark('emitter',victimId,type(slot),slot)
                        if type(slot)=='number' and parent[slot+1] then
                            local x,y,z=unit:GetPositionXYZ()
                            local q=unit:GetOrientation()
                            mark('effect-body',victimId,slot,x,y,z,q[4],q[1],q[2],q[3])
                            visit(unit,slot,slot)
                        end
                    end
                    return attach(unit,slot,unpack(arg))
                end`:''
  return `
        if ${ready} then
            victim=children()[1]
            if victim then
                victimId=entity(victim)${hook}
            end
        end
        if ${active} then
            if victim and not victim:BeenDestroyed() and not victim.Dead then
                local source=GetArmyBrain(2):GetListOfUnits(categories.COMMAND,false,true)[1]
                local amounts={${amounts.join(',')}}
                local amount=amounts[t-${first}+1]
                mark('hit',victimId,entity(source),'Normal',amount,victim:GetHealth())
                mark('prior',victimId,entity(victim:GetParent()),victim:IsUnitState('Attached'),
                    victim:GetCurrentLayer(),not not victim.Dead)
                Damage(source,victim:GetPosition(),victim,amount,'Normal')
                local gone=victim:BeenDestroyed()
                mark('after',victimId,gone and '-' or victim:GetHealth(),gone or not not victim.Dead,gone)
            else
                mark('absent',entity(owner))
            end
        end
        if victim and victim:BeenDestroyed() then
            mark('gone',victimId)
            victim=nil
        end`
}

function replacement({hit,damage,probe}){
  const hook=probe?`
                local killed=victim.OnKilled
                if killed then
                    victim.OnKilled=function(self,...)
                        if open then mark('killed',victimId) end
                        return killed(self,unpack(arg))
                    end
                end`:''
  return `
        if t==${hit} then
            victim=children()[1]
            if victim then
                local source=GetArmyBrain(2):GetListOfUnits(categories.COMMAND,false,true)[1]
                victimId=entity(victim)
                mark('hit',victimId,entity(source),'Normal',${damage},victim:GetHealth())${hook}
                Damage(source,victim:GetPosition(),victim,${damage},'Normal')
            else
                mark('absent',entity(owner))
            end
        end
        if victim and victim:BeenDestroyed() then
            mark('gone',victimId)
            victim=nil
        end`
}

function observation({paths,worker,owner}){
  const routes=Object.entries(paths).map(([id,p])=>
    "        ['"+id+"']={"+p.chain.map(v=>v.slot).join(',')+"}")
  return `
    local open=true
    local routes={
${routes.join(',\n')}
    }
    local function observe(u)
        local id=u:GetEntityId()
        local key=u:GetUnitId()
        mark('unit',id,key,entity(u:GetParent()),entity(u:GetFocusUnit()),
            u:IsUnitState('Repairing'),u:IsUnitState('Building'),u:GetWorkProgress(),u:GetBuildRate(),u:GetHealth(),
            u:IsUnitState('Attached'),u:GetCurrentLayer())
        local x,y,z=u:GetPositionXYZ()
        local q=u:GetOrientation()
        mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs(routes[key]) do
            local a,b,c=u:GetPositionXYZ(slot)
            local dx,dy,dz=u:GetBoneDirection(slot)
            mark('point',id,slot,a,b,c,dx,dy,dz)
        end
    end
    local function sample(list)
        mark('frame',entity(target),target:GetHealth(),table.getn(list),
            brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
            brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
        observe(owner)${worker===owner?'':'\n        observe(worker)'}
        for _,pod in ipairs(list) do observe(pod) end
    end
    if owner.AddOnTransportAttachCallback then
        owner:AddOnTransportAttachCallback(function(parent,seat,u)
            if open then mark('attach',entity(u),entity(parent),seat or '-') end
        end)
    end
    if owner.AddOnTransportDetachCallback then
        owner:AddOnTransportDetachCallback(function(parent,seat,u)
            if open then mark('detach',entity(u),entity(parent),seat or '-') end
        end)
    end`
}

function scenario(plan){
  const {spawns,child,probe,start,clear,resume,cap,item,issue}=plan
  const names=['owner','target','worker']
  const create=spawns.map(([id,x,z],i)=>"    local "+names[i]+"=place('"+id+"',"+x+","+z+")")
  if(plan.worker===plan.owner)create.push('    local worker=owner')
  const enhance=item?`
        if t==${issue} then
            mark('issue',entity(owner),'${item}')
            IssueScript({owner},{TaskName='EnhanceTask',Enhancement='${item}'})
        end`:''
  const equipped=item?`
            mark('equipped',entity(owner),'${item}',not not owner:HasEnhancement('${item}'))`:''
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,value in ipairs(arg) do
        if type(value)=='number' then value=string.format('%.17g',value) end
        table.insert(fields,tostring(value))
    end
    LOG(table.concat(fields,'|'))
end
local function entity(u)
    return u and u:GetEntityId() or -1
end
local function place(key,x,z)
    local u=CreateUnit(key,1,x,16,z,0,0,0,1,'Land')
    u:SetFireState('1')
    mark('spawn',entity(u),key,1,x,16,z)
    return u
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
${create.join('\n')}
    local function children()
        local list={}
        for _,u in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false,false)) do
            if not u:BeenDestroyed()${plan.hit?' and not u.Dead':''} and u:GetUnitId()=='${child}' then table.insert(list,u) end
        end
        return list
    end${probe?observation(plan):''}${plan.hit?'\n    local victim,victimId':''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()${enhance}${plan.amounts?bandDamage(plan):plan.hit?replacement(plan):''}
        if t==${start} then
            target:SetHealth(worker,2150)
            mark('damage',entity(target),target:GetHealth())
        end
        if t==${start} or t==${resume} then
            mark('repair',entity(worker),entity(target))
            IssueRepair({worker},target)
        elseif t==${clear} then
            mark('clear',entity(worker))
            IssueClearCommands({worker})
        end
        if t==5 or t==${start-1} or t==${start} or t==${clear} or t==${resume-1} or t==${cap-2} then
            local list=children()
            mark('site',entity(target),target:GetHealth(),table.getn(list),entity(list[1]))${equipped}
        end${probe?'\n        sample(children())':''}
        WaitTicks(1)
    end${probe?'\n    open=false':''}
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
