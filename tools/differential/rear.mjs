import assert from 'node:assert/strict'
// T640. Opposed URS0201 crossing with live torpedo defense.
export const cap=252
function rear(probe,time,shore){
  const start=shore?'451,27.1796875,610':'112,14,136'
  const goal=shore?'451,25,632':'112,12,158'
  const battery=shore?'446,25,630':'112,12,172'
  if(typeof probe!=='boolean')throw new TypeError('probe')
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
${shore?"local framework=import('/lua/ScenarioFramework.lua')\n":''}function OnPopulate()
    setup.InitializeArmies()${shore?"\n    framework.SetPlayableArea('AREA_1',false)":''}
end
local function mark(kind,...)
    local fields={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(fields,tostring(v))
    end
    LOG(table.concat(fields,'|'))
end${probe?observer:''}
local function run()
    WaitTicks(5)
    local ship=CreateUnit('urs0201',1,${start},0,0,0,1,'Land')
    ship:SetFireState('2')
    mark('spawn',ship:GetEntityId(),ship:GetUnitId(),ship:GetCurrentLayer(),ship:GetHealth())${probe?'\n    bind(ship,4,ship)':''}
    local target
    while GetGameTick()<${cap-1} do
        local tick=GetGameTick()
        if tick==${time} then
            target=CreateUnit('ueb2109',2,${battery},0,1,0,0,'Water')
            target:SetFireState('2')
            mark('spawn',target:GetEntityId(),target:GetUnitId(),target:GetCurrentLayer(),target:GetHealth())${probe?'\n            bind(target,1,ship)':''}
        end
        if tick==50 then
            IssueMove({ship},{${goal}})
            mark('move',ship:GetEntityId(),${goal})
        end
        if math.mod(tick,5)==0 or target then
            local x,y,z=ship:GetPositionXYZ()
            mark('actor',ship:GetEntityId(),ship:GetCurrentLayer(),x,y,z)
            if target then
                mark('health',ship:GetEntityId(),ship:GetHealth(),target:GetEntityId(),target:GetHealth())
            end
        end${probe?'\n        if target then pose(ship,0) follow() end':''}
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
const observer=`
local function pose(u,n)
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('body',n,u:GetEntityId(),u:GetCurrentLayer(),x,y,z,q[4],q[1],q[2],q[3],u:IsUnitState('Moving'))
    local m=u.AnimManip
    if m and m.GetAnimationTime then
        local ok,t,r,d,f=pcall(function()
            return m:GetAnimationTime(),m:GetRate(),m:GetAnimationDuration(),m:GetAnimationFraction()
        end)
        if ok then mark('clock',n,t,r,d,f) end
    end
    for _,slot in ipairs({0,7,19,23,25,44,12,22,24,43}) do
        local a,b,c=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',n,slot,a,b,c,i,j,k)
    end
end
local shots={}
local function motion(tag,n,p)
    local x,y,z=p:GetPositionXYZ()
    local q=p:GetOrientation()
    local i,j,k=p:GetVelocity()
    mark(tag,n,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],i,j,k)
end
local function observe(n,p)
    table.insert(shots,{n=n,p=p,id=p:GetEntityId(),tick=GetGameTick()})
    local hit=p.OnImpact
    if hit then
        p.OnImpact=function(self,kind,other,...)
            if GetGameTick()<${cap-1} then
                mark('impact',n,self:GetEntityId(),kind,other and other:GetEntityId() or -1)
                motion('contact',n,self)
            end
            return hit(self,kind,other,unpack(arg))
        end
    end
end
local function follow()
    for _,s in ipairs(shots) do
        if not s.done then
            if s.p:BeenDestroyed() then
                mark('lost',s.n,s.id)
                s.done=true
            elseif GetGameTick()>s.tick then
                motion('flight',s.n,s.p)
                local ok,t=pcall(function() return s.p:GetCurrentTargetPosition() end)
                if ok and t then mark('goal',s.n,t[1],t[2],t[3]) end
            end
        end
    end
end
local seq=0
local function bind(u,index,ship)
    local w=u:GetWeapon(index)
    if not w or not w.CreateProjectileForWeapon then mark('absent',index) return end
    local create=w.CreateProjectileForWeapon
    mark('bind',u:GetEntityId(),index,w:GetBlueprint().Label)
    w.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${cap-1} then return create(self,selector,unpack(arg)) end
        seq=seq+1
        local n=seq
        local target=self:GetCurrentTarget()
        mark('launch',n,u:GetEntityId(),index,type(selector),tostring(selector),target and target:GetEntityId() or -1)
        if target and not target:BeenDestroyed() then
            local x,y,z=target:GetPositionXYZ()
            local ok,t=pcall(function() return self:GetCurrentTargetPos() end)
            local layerOk,layer=pcall(function() return target:GetCurrentLayer() end)
            mark('aim',n,layerOk and layer or '-',x,y,z,ok and t and t[1] or '-',ok and t and t[2] or '-',ok and t and t[3] or '-')
        end
        local a,b,c=u:GetPositionXYZ(selector)
        mark('muzzle',n,a,b,c)
        pose(ship,n)
        local function result(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                motion('birth',n,p)
                observe(n,p)
            else
                mark('no-shot',n)
            end
            pose(ship,-n)
            return unpack(arg)
        end
        return result(create(self,selector,unpack(arg)))
    end
end`

export const rearCases=['640','640b'].flatMap(trial=>[false,true].map(probe=>({
  id:'rear-'+trial+'-'+(probe?'p':'a'),kind:'rear',field:'beach',probe
})))

export const shoreCases=[false,true].map(probe=>({
  id:'rear-642-'+(probe?'p':'a'),kind:'rear',field:'syrtis',probe
}))

export function placementTick(id){
  if(id.startsWith('rear-642-'))return 148
  return id.startsWith('rear-640b-')?183:160
}

export function crossing(options){
  const planned=[...rearCases,...shoreCases].find(r=>r.id===options.id)
  assert.deepEqual(options,planned)
  return {plan:{...options,cap},script:rear(options.probe,placementTick(options.id),options.field==='syrtis')}
}

const motion='serial shot x y z w qx qy qz vx vy vz'
export const rearFields={
  spawn:'entity unit layer health',move:'entity x y z',actor:'entity layer x y z',
  health:'entity health target targetHealth',end:'',
  body:'serial entity layer x y z w qx qy qz moving',
  clock:'serial time rate duration fraction',
  point:'serial slot x y z fx fy fz',
  contact:motion,flight:motion,birth:motion,
  impact:'serial shot kind target',lost:'serial shot',
  goal:'serial x y z',absent:'index',bind:'entity weapon label',
  launch:'serial entity weapon type selector target',
  aim:'serial layer x y z tx ty tz',muzzle:'serial x y z','no-shot':'serial'
}
export const rearProbes=Object.keys(rearFields).slice(5)
const slots=[0,7,19,23,25,44,12,22,24,43]
export function inspectRear(job,left){
  const {id,kind,probe,field}=job
  assert.equal(crossing({id,kind,probe,field}).plan.cap,job.cap)
  return inspectCrossing(job,left,{
    fields:rearFields,probes:rearProbes,slots,placed:placementTick(id),
    layers:['Land','Water'],bindings:[['urs0201',4,'AntiTorpedoF'],['ueb2109',1,'Turret01']],
    launchers:{4:['Muzzle_Front','Muzzle_Back']},
  })
}

export function inspectCrossing(job,left,{fields,probes,slots,placed,layers,bindings,launchers,allowEmpty=false}) {
  const {probe} = job
  const owners=new Map(),trace=new Map()
  const shots=[],bodies=[],binds=[],spawns=[]
  let ship,enemy,body
  const crossings=[]
  for(const [i,{tick,marker}] of left.entries()){
    const [tag,...v]=marker.split('|'),t=+tick
    assert(Object.hasOwn(fields,tag),tag)
    assert.equal(v.length,fields[tag].split(' ').filter(Boolean).length,tag)
    if(!probe)assert(!probes.includes(tag))
    const [key,a]=v
    if(tag==='spawn'){
      owners.set(key,a)
      spawns.push([t,a])
      if(a==='urs0201')ship=key
      if(a==='ueb2109')enemy=key
    }else if(tag==='actor'){
      assert.equal(key,ship)
      if(crossings.at(-1)!==a)crossings.push(a)
    }else if(tag==='bind'){
      binds.push([owners.get(key),+a,v[2]])
    }else if(tag==='body'){
      assert.equal(a,ship)
      body={serial:+key,tick:t,layer:v[2],clock:null,slots:[]}
      bodies.push(body)
    }else if(tag==='clock'){
      assert.deepEqual([t,+key,body.clock,body.slots.length],[body.tick,body.serial,null,0])
      body.clock=v.slice(1).map(Number)
    }else if(tag==='point'){
      assert.deepEqual([t,+key,+a],[body.tick,body.serial,slots[body.slots.length]])
      body.slots.push(+a)
      trace.set(i,{entity:ship,slot:+a,input:body})
    }else if(tag==='launch'){
      assert.equal(+key,shots.length+1)
      assert.equal(v[3],'string')
      if(a===ship){
        assert(Object.hasOwn(launchers,v[2]) && launchers[v[2]].includes(v[4]),marker)
      }else assert.deepEqual([a,v[2],v[4],v[5]],[enemy,'1','Turret_Muzzle',ship])
      shots.push({serial:+key,tick:t,entity:a,weapon:+v[2],selector:v[4],target:v[5]})
    }else if(['aim','muzzle','birth','contact','impact','flight','goal','lost','no-shot'].includes(tag)){
      const shot=shots[+key-1]
      assert(shot)
      if(['aim','muzzle','birth','no-shot'].includes(tag)){
        assert.equal(t,shot.tick)
        if(allowEmpty && tag==='muzzle' && !shot.reads) shot.reads=1
        if(allowEmpty && tag==='no-shot'){
          assert.equal(shot.reads,2)
          shot.empty=true
        }else{
          const order=['aim','muzzle','birth']
          assert.equal(tag,order[shot.reads??0])
        }
        shot.reads=(shot.reads??0)+1
      }else{
        assert(shot.projectile)
        if(tag!=='goal')assert.equal(a,shot.projectile)
      }
      trace.set(i,{entity:shot.entity,input:shot})
      if(tag==='birth')shot.projectile=a
    }
  }
  assert.deepEqual(spawns,[[5,'urs0201'],[placed,'ueb2109']])
  assert(owners.has(ship)&&owners.has(enemy))
  assert.deepEqual(crossings,layers)
  assert.deepEqual([+left.at(-1).tick,left.at(-1).marker],[job.cap-1,'end'])
  if(probe){
    assert.deepEqual(binds,bindings)
    assert(shots.every(t=>t.reads===3&&(t.projectile||t.empty)))
    assert(shots.length&&bodies.length)
    for(const b of bodies)assert.deepEqual(b.slots,slots)
  }
  return {owners,describe:i=>trace.get(i),summary:{shots,bodies}}
}

export function activateRear(job,events,add){
  add('urs0201','movement','move','enter water under live torpedo fire')
  add('urs0201','terrain','actor','land to water transition')
  if(!job.probe)return
  activateCrossing(events,add,slots)
}

export function activateCrossing(events,add,slots) {
  for(const k of slots)add('urs0201','attachment','point','crossing slot '+k,events.points['urs0201/'+k]??null)
  for(const [id,scope]of [['urs0201','defensive projectile'],['ueb2109','incoming torpedo']]){
    for(const stage of ['muzzle','birth','flight','contact'])
      add(id,'weapons',stage,scope,events.rear.byUnit[id+'/'+stage]??null)
    for(const stage of ['aim','goal'])
      add(id,'targeting',stage,scope,events.rear.byUnit[id+'/'+stage]??null)
  }
}
