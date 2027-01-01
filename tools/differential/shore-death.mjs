import assert from 'node:assert/strict'
import { observation } from './sink.mjs'

const parents=[-1,0,0,0,0,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8,10,12,19,22,23,0,0,7,9,11,13,13,14,15,16,17,17,17,17,18,20,21,24,25]
const branch=[0,7,19,23,25,44]
const cap=520
const times={early:179,late:219}
export const shoreDeathCases=Object.keys(times).flatMap(when=>[false,true].map(probe=>({
  id:'sink-648-'+when+'-'+(probe?'p':'a'),kind:'shoreDeath',field:'syrtis',probe
})))

export const shoreSeedCases=shoreDeathCases.slice(2).map(c=>({...c,id:c.id.replace('late-','late-9828-')}))

export const shoreEarlySeedCases=shoreDeathCases.slice(0,2).map(c=>({...c,id:c.id.replace('early-','early-9828-')}))

export const shoreLateCases=shoreDeathCases.slice(2).map(c=>({...c,id:c.id.replace('648-late-','650-late-9823-')}))

function observer(){
  return observation({parents})+`
    local stamp=0
    local function clock(name,manip)
        if manip and manip.GetAnimationTime then
            local ok,t,r,d,p=pcall(function()
                return manip:GetAnimationTime(),manip:GetRate(),manip:GetAnimationDuration(),manip:GetAnimationFraction()
            end)
            if ok then mark('travel',stamp,name,t,r,d,p) return end
        end
        mark('travel',stamp,name,'-','-','-','-')
    end
    local function flag(value)
        if value==nil then return '-' end
        if type(value)=='boolean' then return value and 1 or 0 end
        return type(value)
    end
    local function snapshot(stage,full)
        if unit:BeenDestroyed() then return end
        stamp=stamp+1
        local x,y,z=unit:GetPositionXYZ()
        local q=unit:GetOrientation()
        mark('sample',stamp,stage,sequence,draw,x,y,z,q[4],q[1],q[2],q[3])
        mark('status',stamp,unit:GetCurrentLayer(),flag(unit.AT1),flag(unit.IsWaiting),flag(unit.Walking),flag(unit.StopSink))
        clock('move',unit.AnimManip)
        clock('death',unit.DeathAnimManip)
        if full then
            for _,s in ipairs({${branch.join(',')}}) do
                local a,b,c=unit:GetPositionXYZ(s)
                local i,j,k=unit:GetBoneDirection(s)
                mark('branch',stamp,s,a,b,c,i,j,k)
            end
        end
    end
    local function hook(name)
        local fn=unit[name]
        if not fn then return end
        unit[name]=function(self,...)
            if active then
                snapshot(name,true)
                if name=='SeabedWatcher' or name=='SinkDestructionEffects' then
                    local x,y,z=self:GetPositionXYZ()
                    mark('level',stamp,name,x,z,GetSurfaceHeight(x,z),GetTerrainHeight(x,z),GetTerrainTypeOffset(x,z))
                end
            end
            return fn(self,unpack(arg))
        end
    end
    hook('OnKilled')
    hook('DeathThread')
    hook('PlayAnimationThread')
    hook('CreateDestructionEffects')
    hook('DestroyUnit')
    hook('StartSinking')
    hook('SeabedWatcher')
    hook('CreateWreckage')
    hook('SinkDestructionEffects')
    local selectAction=unit.ChooseAnimBlock
    if selectAction then
        unit.ChooseAnimBlock=function(self,...)
            local function selected(...)
                local action=arg[1]
                if active then
                    local group='-'
                    if type(action)=='table' and type(action.Animation)=='string' then
                        local path=string.lower(action.Animation)
                        if string.find(path,'asink03') then group=272
                        elseif string.find(path,'asink02') then group=271
                        else group='other' end
                    end
                    mark('choice',sequence,draw,group)
                    snapshot('selection',true)
                end
                return unpack(arg)
            end
            return selected(selectAction(self,unpack(arg)))
        end
    end
    local impact=unit.OnImpact
    if impact then
        unit.OnImpact=function(self,...)
            if active then
                mark('impact',id,arg[1],self.GroundImpacted and 1 or 0)
                snapshot('impact',true)
            end
            return impact(self,unpack(arg))
        end
    end
    local readPosition=unit.GetPosition
    unit.GetPosition=function(self,...)
        local result=readPosition(self,unpack(arg))
        if active and type(arg[1])=='number' then snapshot('consumer',false) end
        return result
    end`
}

export const killTick=id=>times[id.split('-')[2]]

export function shoreDeath(options){
  assert.deepEqual(options,[...shoreDeathCases,...shoreSeedCases,...shoreEarlySeedCases,...shoreLateCases].find(r=>r.id===options.id))
  const {probe,id}=options
  const kill=killTick(id)
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
local framework=import('/lua/ScenarioFramework.lua')
function OnPopulate()
    setup.InitializeArmies()
    framework.SetPlayableArea('AREA_1',false)
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end
local function run()
    WaitTicks(5)
    local unit=CreateUnit('urs0201',1,451,27.1796875,610,0,0,0,1,'Land')
    local id=unit:GetEntityId()
    unit:SetFireState('2')
    local layer=unit:GetCurrentLayer()
    mark('spawn',id,unit:GetUnitId(),layer,unit:GetHealth())
    local active=false
    local gone=false
${probe?observer():''}
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()
        if tick==50 then
            IssueMove({unit},{451,25,632})
            mark('move',id,451,25,632)
        end
        if tick==148 then
            local target=CreateUnit('ueb2109',2,446,25,630,0,1,0,0,'Water')
            target:SetFireState('2')
            mark('spawn',target:GetEntityId(),target:GetUnitId(),target:GetCurrentLayer(),target:GetHealth())
        end
        if not gone and not unit:BeenDestroyed() then
            local current=unit:GetCurrentLayer()
            if current~=layer then
                mark('layer',id,layer,current)
                layer=current
            end
            if tick==${kill} then
                local x,y,z=unit:GetPositionXYZ()
                mark('kill',id,layer,x,y,z)
                active=true${probe?"\n                snapshot('before',true)":''}
                unit:Kill()${probe?"\n                snapshot('after',true)":''}
            end${probe?"\n            if tick>=176 and not unit:BeenDestroyed() then snapshot('update',tick<=220) end":''}
        end
        if not gone and unit:BeenDestroyed() then
            active=false
            gone=true
            mark('gone',id)
        end
        WaitTicks(1)
    end
    if not gone then mark('present',id) end
    active=false
    mark('end')
end
function OnStart()
    for army=1,2 do
        GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
  return {plan:{...options,cap},script}
}

export const shoreDeathFields={
  spawn:'entity unit layer health',move:'entity x y z',layer:'entity old layer',
  kill:'entity layer x y z',gone:'entity',present:'entity',end:'',
  random:'draw helper low high result',offset:'sequence x y z draw',stage:'name sequence draw',
  read:'sequence slot x y z draw',pose:'sequence x y z w qx qy qz seconds rate duration',
  point:'sequence slot x y z fx fy fz',
  projectile:'selector entity x y z w qx qy qz draw',
  impact:'entity kind prior',sample:'stamp operation sequence draw x y z w qx qy qz',
  status:'stamp layer thread waiting walking stopped',travel:'stamp controller time rate duration fraction',
  branch:'stamp slot x y z fx fy fz',choice:'sequence draw group',
  level:'stamp operation x z surface terrain offset'
}
export const shoreDeathProbes=Object.keys(shoreDeathFields).slice(7)

export function inspectShoreDeath(job,rows){
  const {id,kind,field,probe}=job
  assert.equal(shoreDeath({id,kind,field,probe}).plan.cap,job.cap)
  const owners=new Map(),trace=new Map(),ops={},levels=[]
  let ship,choices=[],last,seq=0,draw=0,samples=0
  const count={},flags=new Set()
  for(const [i,row]of rows.entries()){
    const [tag,...v]=row.marker.split('|'),tick=+row.tick
    assert(Object.hasOwn(shoreDeathFields,tag),tag)
    assert.equal(v.length,shoreDeathFields[tag].split(' ').filter(Boolean).length,row.marker)
    if(!probe)assert(!shoreDeathProbes.includes(tag))
    const [a,b]=v
    count[tag]=(count[tag]??0)+1
    if(tag==='spawn'){
      owners.set(a,b)
      if(b==='urs0201')ship=a
    }
    if(tag==='layer')flags.add(v[2])
    if(tag==='kill'){
      assert.equal(tick,killTick(id))
      assert.deepEqual([a,b],[ship,'Water'])
    }
    if(tag==='stage')ops[a]=(ops[a]??0)+1
    if(tag==='choice')choices.push({tick,group:v[2]})
    if(tag==='level')levels.push({tick,fields:v})
    if(tag==='read')assert.equal(+a,++seq)
    if(tag==='random')assert.equal(+a,++draw)
    if(tag==='sample'){
      assert.equal(+a,++samples)
      last={tick,stage:b,serial:samples}
    }
    if(shoreDeathProbes.includes(tag)){
      trace.set(i,{entity:ship,slot:['point','branch','read'].includes(tag)?+b:undefined,
        input:{call:last,sequence:seq,draw}})
    }
  }
  assert.deepEqual([...owners.values()],['urs0201','ueb2109'])
  assert(flags.has('Water'))
  assert.deepEqual([count.move,count.kill,(count.gone??0)+(count.present??0)],[1,1,1])
  assert.deepEqual([+rows.at(-1).tick,rows.at(-1).marker],[cap-1,'end'])
  if(probe){
    assert(samples>0)
    assert.equal(count.status,samples)
    assert.equal(count.travel,2*samples)
    assert.equal(count.pose??0,seq)
  }
  return {owners,describe:i=>trace.get(i),summary:{ops,levels,choices,seq,draw,samples,poseFieldsOnly:true}}
}

export function activateShoreDeath(job,events,add){
  add('urs0201','movement','move','enter water before destruction')
  add('urs0201','terrain','layer','transition to water')
  add('urs0201','destruction','kill','water death')
  if(!job.probe)return
  if(events.shoreDeath.ops.SeabedWatcher)add('urs0201','sinking','stage','seabed contact check')
  if(events.shoreDeath.ops.SinkDestructionEffects)add('urs0201','death-effects','stage','sinking effects')
  for(const [path,record]of Object.entries(events.points)){
    if(path.startsWith('urs0201/'))add('urs0201','attachment','point','death read chain '+path.split('/')[1],record)
  }
}
