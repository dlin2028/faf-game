import assert from 'node:assert/strict'
import { observer } from './aim.mjs'
import { aimFields, aimProbes } from './aim-observations.mjs'

export const stormCases=['637','638-9828'].flatMap(trial=>[false,true].map(probe=>({
  id:'storm-'+trial+'-'+(probe?'p':'a'),kind:'storm',field:'syrtis',probe
})))
export const stormFields={
  ...aimFields,
  strike:'entity source amount health',
  status:'entity dead gone storm',
  branch:'entity phase draws',
  clock:'entity control time duration fraction rate',
  burst:'entity serial type selector slot scale draws',
  center:'entity serial x y z w qx qy qz time duration fraction rate',
  segment:'entity slot serial x y z fx fy fz',
  pick:'entity choice draws',
  random:'serial low high result',
  create:'unit army x y z h p r draws',
  created:'entity army layer x y z draws',
  attach:'entity phase type selector serial',
  death:'entity layer serial x y z w qx qy qz',
  joint:'entity slot serial x y z fx fy fz',
  end:''
}
export const stormProbes=[...aimProbes,'branch','clock','pick','random','create',
  'created','attach','death','joint','burst','center','segment']

const cap=220
const hooks=`
    local draws,serial,creating=0,0,false
    local follow,storm
    local function randomArg(n)
        if n==nil then return '-' end
        return n
    end
    local random=Random
    _G.Random=function(...)
        local result=random(unpack(arg))
        if GetGameTick()<219 then
            draws=draws+1
            mark('random',draws,randomArg(arg[1]),randomArg(arg[2]),result)
        end
        return result
    end
    local function record(key)
        local old=unit[key]
        if old then
            unit[key]=function(self,...)
                if GetGameTick()<219 then mark('branch',parent,key,draws) end
                return old(self,unpack(arg))
            end
        end
    end
    for _,key in ipairs({'OnKilled','PlayAnimationThread','DeathThread','CreateWreckage','SpawnElectroStorm'}) do record(key) end
    local choose=unit.ChooseAnimBlock
    if choose then
        unit.ChooseAnimBlock=function(self,...)
            local function selected(...)
                local list=self:GetBlueprint().Display.AnimationDeath
                local index=0
                if list then
                    for i,b in ipairs(list) do if b==arg[1] then index=i end end
                end
                mark('pick',parent,index,draws)
                return unpack(arg)
            end
            return selected(choose(self,unpack(arg)))
        end
    end
    local fx=import('/lua/defaultexplosions.lua')
    local original=fx.CreateDefaultHitExplosionAtBone
    local bursts=0
    local parents={-1,0,1,1,1,1,1,1,1,3,4,5,6,9,10,11,11,12,12,13,14,16,17,17,18,15,17,19,20,21,24}
    fx.CreateDefaultHitExplosionAtBone=function(actor,name,scale,...)
        if actor==unit and GetGameTick()<219 then
            bursts=bursts+1
            local slot=-1
            if type(name)=='number' then slot=name
            else
                for k=0,unit:GetBoneCount()-1 do
                    if unit:GetBoneName(k)==name then slot=k break end
                end
            end
            mark('burst',parent,bursts,type(name),name,slot,scale or '-',draws)
            local a=unit.DeathAnimManip
            local ok,t,d,f,r=pcall(function() return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end)
            local x,y,z=unit:GetPositionXYZ()
            local q=unit:GetOrientation()
            mark('center',parent,bursts,x,y,z,q[4],q[1],q[2],q[3],ok and t or '-',d or '-',f or '-',r or '-')
            local path={}
            local s=slot
            while s and s>=0 do
                table.insert(path,1,s)
                s=parents[s+1]
            end
            for _,k in ipairs(path) do
                local i,j,l=unit:GetPositionXYZ(k)
                local dx,dy,dz=unit:GetBoneDirection(k)
                mark('segment',parent,k,bursts,i,j,l,dx,dy,dz)
            end
        end
        return original(actor,name,scale,unpack(arg))
    end
    local emitter=CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,...)
        if GetGameTick()<219 and u and u.GetUnitId and u:GetUnitId()=='xsl0402' then
            serial=serial+1
            local id=eid(u)
            mark('attach',id,creating and 'inside' or 'outside',type(slot),slot,serial)
            if slot=='Outer_Tentaclebase' then sample(u,id,'create',serial) end
        end
        return emitter(u,slot,unpack(arg))
    end
    local create=CreateUnitHPR
    _G.CreateUnitHPR=function(key,army,x,y,z,h,p,r,...)
        if string.lower(key)~='xsl0402' or GetGameTick()>=219 then
            return create(key,army,x,y,z,h,p,r,unpack(arg))
        end
        mark('create',string.lower(key),army,x,y,z,h,p,r,draws)
        creating=true
        local function created(...)
            creating=false
            storm=arg[1]
            local a,b,c=storm:GetPositionXYZ()
            mark('created',eid(storm),storm:GetArmy(),storm:GetCurrentLayer(),a,b,c,draws)
            follow=watch(storm,target)
            return unpack(arg)
        end
        return created(create(key,army,x,y,z,h,p,r,unpack(arg)))
    end
    local function deathPose()
        local a=unit.DeathAnimManip
        local ok,t,d,f,r=pcall(function() return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate() end)
        if ok then mark('clock',parent,'death',t,d,f,r)
        else mark('clock',parent,a and 'absent' or '-','-','-','-','-') end
        local x,y,z=unit:GetPositionXYZ()
        local q=unit:GetOrientation()
        local tick=GetGameTick()
        mark('death',parent,unit:GetCurrentLayer(),tick,x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs({0,1,2,8}) do
            local i,j,k=unit:GetPositionXYZ(slot)
            local dx,dy,dz=unit:GetBoneDirection(slot)
            mark('joint',parent,slot,tick,i,j,k,dx,dy,dz)
        end
    end`

export function storm(options){
  assert.deepEqual(options,stormCases.find(t=>t.id===options.id))
  const {probe}=options
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
local framework=import('/lua/ScenarioFramework.lua')
function OnPopulate()
    setup.InitializeArmies()
    framework.SetPlayableArea('AREA_1',false)
end
local function mark(kind,...)
    local record={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(record,tostring(v))
    end
    LOG(table.concat(record,'|'))
end
${probe?observer({route:[0,1,15],cap}):''}local function place(key,army,x,z)
    local y=GetTerrainHeight(x,z)
    local u=CreateUnit(key,army,x,y,z,0,0,0,1,'Land')
    u:SetFireState('1')
    mark('spawn',u:GetEntityId(),u:GetUnitId(),army,x,y,z,u:GetCurrentLayer(),u:GetHealth())
    return u
end
local function exercise(source)
    WaitTicks(5)
    local target=place('url0001',2,332,384)
    local unit=place('xsl0401',1,326,376)
    local parent,victim=unit:GetEntityId(),target:GetEntityId()${probe?hooks:''}
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()
        if tick==9 then
            mark('strike',parent,source:GetEntityId(),70000,unit:GetHealth())
            Damage(source,unit:GetPosition(),unit,70000,'Normal')
        end
        local gone=unit:BeenDestroyed()
        local found=-1
        for _,u in GetArmyBrain(1):GetListOfUnits(categories.ALLUNITS,false,true) do
            if u:GetUnitId()=='xsl0402' then found=u:GetEntityId() end
        end
        mark('status',parent,gone or not not unit.Dead,not not gone,found)
        if target:BeenDestroyed() then mark('health',victim,'-',true,true)
        else mark('health',victim,target:GetHealth(),not not target.Dead,false) end${probe?`
        if not gone then deathPose() end
        if storm and not storm:BeenDestroyed() then
            sample(storm,eid(storm),'sample',0)
            follow()
        end`:''}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    local source=nil
    for i=1,2 do
        source=GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]
        source:SetFireState('1')
    end
    ForkThread(exercise,source)
end
`
  return {plan:{...options,cap},script}
}

export function inspectStorm(job,left){
  const {plan}=storm({id:job.id,kind:job.kind,field:job.field,probe:job.probe})
  assert.equal(job.cap,plan.cap)
  const second=job.id.startsWith('storm-638-')
  const owners=new Map(),trace=new Map()
  const counts={},bursts=[],starts=[],draws=[],muzzle=[]
  const attachments = new Map(), branches=[]
  let actor,replacement,creation,health,clock,position
  for(const [i,{marker,tick}]of left.entries()){
    const [stage,...v]=marker.split('|'),t=+tick
    assert(Object.hasOwn(stormFields,stage),stage)
    assert.equal(v.length,stormFields[stage].split(' ').filter(Boolean).length,stage+' '+(i+1))
    if(!job.probe)assert(!stormProbes.includes(stage))
    counts[stage]=(counts[stage]??0)+1
    const [key,slot]=v
    if(stage==='spawn'){
      assert.equal(t,5)
      assert.equal(slot,owners.size?'xsl0401':'url0001')
      assert.equal(v[6],'Land')
      owners.set(key,slot)
      if(slot==='xsl0401')actor=key
    }else if(stage==='strike'){
      assert.equal(key,actor)
      assert.deepEqual([t,+v[2]],[9,70000])
    }else if(stage==='status'){
      assert.equal(key,actor)
      if(v[3]!=='-1'){
        if(!replacement)replacement=v[3]
        assert.equal(replacement,v[3])
        owners.set(replacement,'xsl0402')
      }
    }else if(stage==='health')health={tick:t,target:key,health:slot}
    else if(stage==='clock')clock={tick:t,fields:v.slice(1)}
    else if(stage==='random'){
      assert.equal(+key,counts.random)
      draws.push({tick:t,range:v.slice(1,3),result:v[3]})
    }else if(stage==='branch'){
      assert.equal(key,actor)
      branches.push([t,slot,+v[2]])
    }else if(stage==='pick'){
      assert.deepEqual([t,key,+slot,+v[2]],[9,actor,second?2:1,1])
    }else if(stage==='burst'){
      assert.equal(key,actor)
      bursts.push({tick:t,serial:+slot,selector:v[3],slot:+v[4],scale:v[5],draws:+v[6],path:[]})
    }else if(stage==='center')position={tick:t,body:v.slice(2,9),time:v.slice(9)}
    else if(stage==='segment'){
      const burst=bursts.at(-1)
      assert.equal(t,burst.tick)
      burst.path.push(+slot)
      trace.set(i,{entity:key,slot:+slot,input:{...burst,...position}})
    }else if(stage==='joint'){
      trace.set(i,{entity:key,slot:+slot,input:{clock,draws:draws.length}})
    }else if(stage==='attach'){
      const name=v.slice(1,4).join('/')
      attachments.set(name,(attachments.get(name)??0)+1)
      assert.equal(+v[4],counts.attach)
    }else if(stage==='create')creation={tick:t,fields:v}
    else if(stage==='created'){
      replacement=key
      owners.set(replacement,'xsl0402')
    }else if(stage==='start'){
      assert.equal(key,replacement)
      starts.push({tick:t,selector:v[3],target:v[4],enabled:v[5]})
    }else if(stage==='exit')muzzle.push({tick:t,xyz:v.slice(2)})
    else if(stage==='point'){
      trace.set(i,{entity:key,slot:+slot,input:{phase:v[2],serial:+v[3],creation,health}})
    }
  }
  assert.deepEqual([counts.spawn,counts.strike,counts.health,counts.status,counts.end],[2,1,214,214,1])
  assert.equal(left.at(-1).marker,'end')
  assert.equal(+left.at(-1).tick,219)
  if(job.probe){
    const born=second?68:69
    assert.deepEqual(branches,[[9,'OnKilled',0],[9,'PlayAnimationThread',0],[9,'DeathThread',2],
      [born,'CreateWreckage',514],[born,'SpawnElectroStorm',514]])
    assert.deepEqual([counts.pick,counts.created,counts.create,counts.bind],[1,1,1,1])
    assert.deepEqual([counts.death,counts.joint,counts.segment,counts.pose,counts.point],
      [born-4,4*(born-4),20,second?195:194,second?585:582])
    assert.deepEqual(bursts.map(b=>b.path),second?
      [[0,1,8],[0,1,2],[0,1,3,9],[0,1,6],[0,1,6,12],[0,1,2]]:
      [[0,1,2],[0,1,6,12],[0,1,4,10],[0,1,5],[0,1,4],[0,1,2]])
    assert.equal(draws.length,second?945:927)
    assert.equal(creation.tick,second?68:69)
    assert.deepEqual(bursts.map(t=>[t.tick,t.slot]),second?
      [[9,8],[29,2],[30,9],[31,6],[32,12],[68,2]]:
      [[9,2],[29,12],[31,10],[32,5],[33,4],[69,2]])
    assert.deepEqual([...attachments],[
      ['inside/string/Outer_Tentaclebase',6],['outside/number/-1',4],
      ['outside/number/0',second?9:2],['outside/string/Muzzle',84]
    ])
    assert.deepEqual([counts.start,counts.impact,counts.damage],[39,second?80:79,11])
    assert.equal(starts[0].tick,second?69:70)
    assert.equal(starts[0].enabled,'true')
    assert.equal(muzzle.length,starts.length)
  }
  return {owners,describe:i=>trace.get(i),summary:{bursts,starts,muzzle,draws,creation}}
}

export function activateStorm(job,events,add){
  add('xsl0401','destruction','strike','lethal damage to a completed experimental')
  if(!job.probe)return
  add('xsl0401','death-effects','burst','named and numeric burst requests')
  add('xsl0401','attachment','segment','burst slots and contributing parents')
  add('xsl0401','attachment','joint','periodic torso and head paths')
  add('xsl0402','attachment','point','replacement emitter and muzzle paths')
  add('xsl0402','weapons','start','automatic beam starts after creation')
  add('xsl0402','targeting','impact','beam contact with the passive target')
  add('url0001','damage','damage','damage callbacks from the replacement')
}
