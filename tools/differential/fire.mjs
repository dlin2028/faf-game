import assert from 'node:assert/strict'
import { table } from './tables.mjs'
import { groundTarget, targetObservation } from './ground-targets.mjs'
import { coastalPlan, followDeployment } from './coastal.mjs'
import { strikePlan, rackObserver, flightObserver } from './strike.mjs'
import { precisionPlan, precisionRoute, selectMode, modeSample, ammoSample, sniper } from './long-range.mjs'
import { scoutPlan, scoutCommands, observeGate, scoutSample } from './scout.mjs'
import { indirectSupport } from './indirect.mjs'

const pilot=['uel0106','url0107','ual0106','uel0202','xsl0202','uel0303','url0202','xsb2101']
export const fireCases=[false,true].map(probe=>({
  id:'fire-1-'+(probe?'p':'a'),kind:'fire',field:'flat',probe,
  actors:pilot.map((id,i)=>({id,x:44+56*(i%4),z:i<4?72:120})),
}))

// Resolve the screened model instead of deriving its path from an actor ID.
let inventory
function sources() {
  const read=name=>table(new URL('../../spec/'+name+'.tsv',import.meta.url))
  const fixture='reference/fixtures/T306/'
  return inventory ??= {
    models:new Map(read(fixture+'support').map(r=>[r.id,r])),
    mounts:Map.groupBy(read(fixture+'weapons'),r=>r.id),
    declarations:Map.groupBy(read('v2/weapons/declarations'),r=>r.key.split('/')[0]),
    pairs:new Map(read('v2/weapons/pairs').map(r=>[[r.model,r.kind,r.selector].join('|'),r])),
  }
}

export function fireActor(id) {
  const {models,mounts,declarations,pairs}=sources()
  assert(models.has(id),'unknown fire actor '+id)
  const {model,count}=models.get(id)
  const route=new Set([0])
  const guns=(mounts.get(id)??[]).map(w=>{
    const index=Number(w.index0)+1
    const rows=(declarations.get(id)??[]).filter(r=>r.key.startsWith(id+'/'+index+'/'))
    const muzzles=rows.map(r=>{
      const [,,rack,muzzle]=r.key.split('/').map(Number)
      const selector=r.kind==='numeric'?Number(r.selector):r.selector
      const pair=pairs.get([model,r.kind,r.selector].join('|'))
      const slots=pair && pair.refPath!=='-' ? pair.refPath.split('>').map(Number) : []
      if(slots.length) {
        // T306 includes later confirmations such as XRB2309 (T223).
        if(r.model!=='-')assert.equal(r.model,model)
        assert.equal(slots[0],0)
        assert.equal(slots.at(-1),+pair.refSlot)
        assert(slots.every((s,k)=>Number.isSafeInteger(s) && s<+count && (!k || s>slots[k-1])),'invalid muzzle path')
        for(const slot of slots)route.add(slot)
      }
      return {rack,muzzle,selector,route:slots}
    })
    return {index,label:w.label,min:+w.minRadius,max:+w.maxRadius,muzzles}
  })
  return {model,route:[...route],mounts:guns}
}

// T342 seeded cases and their isolated reductions use the runtime inventory.
// T338 has a frozen script and event schema.
export const runtimeMounts=id=>/^fire-(?:\d+-\d+|one|precision-(?:normal|sniper|change|disrupt|cannon)|cloak-(?:visible|hide|reveal|move)|coast-(?:east|west)-[a-z0-9]+|fleet-(?:east|turn|intercept|reverse)-[a-z0-9]+|strike-[a-z0-9]+|indirect-[a-z0-9]+|air-\d+-\d+|aa-(?:idle|issue)|return-(?:hold|move))-/.test(id)

export function fire(options={},observation) {
  const {id,actors,air=false,nanite,revisit,field='flat',probe=false,start=20,cap=200,health=[start+1,50,100,150,cap-2]}=options
  const extra=precisionPlan(options) ?? scoutPlan(options) ?? strikePlan(options) ?? coastalPlan(options)
  const ground=extra?.ground??groundTarget(options)
  const water=extra?.coastal || extra?.strike?.water
  assert.equal(field,water?'beach':'flat')
  assert.equal(typeof probe,'boolean')
  const upgrade=/^fire-aa-(idle|issue)-[ap]$/.exec(id??'')?.[1]
  assert.equal(nanite,upgrade,'invalid enhancement control')
  const repeat=/^fire-return-(hold|move)-[ap]$/.exec(id??'')?.[1]
  assert.equal(revisit,repeat,'invalid aircraft return')
  if(repeat) {
    assert.equal(actors.length,1)
    assert.equal(actors[0].id,'xsl0401')
    assert.equal(start,23)
    assert.equal(cap,200)
  }
  assert.equal(air,extra?.seed===707 || extra?.seed===711 || !!upgrade || !!repeat || /^fire-air-\d+-\d+-[ap]$/.test(id??''),'invalid air firing request')
  if(upgrade) {
    assert.equal(actors.length,1)
    assert.equal(actors[0].id,'url0301')
    assert.equal(start,630)
    assert.equal(cap,810)
  }
  assert([start,cap].every(Number.isSafeInteger) && start>6 && cap>start+2)
  assert(Array.isArray(health) && health.length && health.every((t,i)=>
    Number.isSafeInteger(t) && t>(i?health[i-1]:start) && t<cap-1))
  assert(Array.isArray(actors) && actors.length>0 && actors.length<=8)
  assert.equal(new Set(actors.map(a=>a.id)).size,actors.length,'duplicate fire actor')
  const support=extra?.support??indirectSupport({id,actors,probe,start,cap,health})
  const sites=new Set(['24,124','32,32','224,32'])
  const radii=new Map()
  function site(x,z) {
    assert(x>0 && x<256 && z>0 && (z<144 || water&&(z===192 || air&&z===176)),'outside Actor Lab field')
    const key=[x,z].join(',')
    assert(!sites.has(key),'overlapping fire sites')
    sites.add(key)
  }
  if(support) for(const s of support)site(s.x,s.z)
  const ordered=actors.map(({id,x,z,dx=6,dz=8,heading=0,route,mounts})=>{
    assert([x,z,dx,dz,heading].every(Number.isFinite) && Math.abs(heading)<=360)
    site(x,z)
    site(x+dx,z+dz)
    if (air) {
      assert(Math.abs(dx)===12 && dz===-16,'invalid air crossing')
      site(x-dx,z+dz)
    }
    const resolved=fireActor(id)
    if(extra?.precision==='cannon')precisionRoute(resolved)
    if(route!==undefined)assert.deepEqual(route,resolved.route)
    if(mounts!==undefined)assert.deepEqual(mounts,resolved.mounts)
    const distance=Math.hypot(dx,dz)
    // No manual commands are issued. Keep every hook, including manual
    // weapons, but exclude their reach from the automatic acquisition test.
    const auto=(sources().mounts.get(id)??[]).filter(w=>w.manual!=='1')
    assert(auto.some(w=>{
      const {min,max,muzzles}=resolved.mounts[+w.index0]
      return distance>=min && distance<=max && muzzles.length && muzzles.every(s=>s.route.length)
    }),'no reachable mount with measured routes')
    radii.set(id,Math.max(...auto.map(w=>+w.maxRadius)))
    return {id,x,z,dx,dz,heading,...resolved}
  })
  for(const a of ordered) {
    const radius=radii.get(a.id)
    const distance=Math.hypot(a.x-224,a.z-32)
    const belowMinimum=support && a.mounts.every(m=>distance<m.min)
    assert(distance>radius || belowMinimum,'commander in range')
    for(const b of ordered)if(a!==b) {
      const dx=air ? Math.max(0,Math.abs(a.x-b.x)-Math.abs(b.dx)) : a.x-b.x-b.dx
      assert(Math.hypot(dx,a.z-b.z-b.dz)>radius,'another target in range')
    }
  }
  const plan={kind:'fire',field,probe,start,cap,health:[...health],actors:ordered,enemy:air?'uea0107':'xel0305',power:'urb1201',...(air?{air}: {})}
  if(ground) {
    if(extra)Object.assign(plan,extra)
    else assert.deepEqual([start,cap,health],[20,200,[21,50,100,150,198]])
    Object.assign(plan,{ground,enemy:ground.enemy})
  }
  if(support)plan.support=support
  if(repeat) plan.revisit=repeat
  if(upgrade) Object.assign(plan,{nanite,work:[15,25,100,540,580,629,680]})
  return {plan,script:scenario(plan,runtimeMounts(id),observation)}
}

function diagnostics(stop,air,ground,strike,entry,cloak,precision) {
  return `
local calls=0${strike?rackObserver:''}
local function pose(row,phase,serial)
    local u,id=row.actor,row.id
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,phase,serial,x,y,z,q[4],q[1],q[2],q[3])
    for _,slot in ipairs(row.route) do
        if slot<row.count then
            local a,b,c=u:GetPositionXYZ(slot)
            local i,j,k=u:GetBoneDirection(slot)
            mark('point',id,phase,serial,slot,a,b,c,i,j,k)
        else
            mark('missing',id,phase,serial,slot)
        end
    end
end
local function bind(row,index)
    local u,id=row.actor,row.id
    local gun=u:GetWeapon(index)${cloak?observeGate:''}${strike?`\n    observeRack(row,index,gun)`:''}
    local create=gun and gun.CreateProjectileForWeapon
    mark('bind',id,index,row.count,create and true or false)
    if not create then return end
    gun.CreateProjectileForWeapon=function(self,selector,...)
        if GetGameTick()>=${stop} then return create(self,selector,unpack(arg)) end
        calls=calls+1
        local n=calls
        local target=self:GetCurrentTarget()
        local kind=type(selector)
        mark('launch',n,id,index,kind,tostring(selector),table.getn(arg),target and target:GetEntityId() or -1)${entry?`\n        mark('weapon-layer',n,id,u:GetCurrentLayer())`:''}${strike?`\n        mark(\'source\',n,row.outer or 0)`:''}${ground?targetObservation(ground):''}${air?`
        if target and not target:BeenDestroyed() then
            local a,b,c=target:GetPositionXYZ()
            local q=target:GetOrientation()
            mark('air-aim',n,target:GetEntityId(),target:GetCurrentLayer(),a,b,c,q[4],q[1],q[2],q[3])
        else
            mark('air-aim',n,-1,'-','-','-','-','-','-','-','-')
        end`:''}
        if (kind=='string' and u:IsValidBone(selector)) or
           (kind=='number' and selector>=0 and selector<row.count and selector==math.floor(selector)) then
            local a,b,c=u:GetPositionXYZ(selector)
            mark('muzzle',n,a,b,c)
        else
            mark('unresolved',n)
        end
        pose(row,'before',n)
        local function result(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                local x,y,z=p:GetPositionXYZ()
                local q=p:GetOrientation()
                local i,j,k=p:GetVelocity()
                mark('birth',n,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],i,j,k)${precision?ammoSample:''}
            else
                mark('no-shot',n)
            end
            pose(row,'after',n)
            return unpack(arg)
        end
        return result(create(self,selector,unpack(arg)))
    end
end`
}

function scenario({actors,probe,cap,start,health,enemy,power,air,nanite,work,revisit,support,ground,strike,coastal,entry,submerged,cloak,precision},runtime,observation) {
  const bindings=runtime?`local live=row.actor:GetWeaponCount()
        mark('runtime',row.id,live)
        for index=1,live do bind(row,index) end
        for _,index in ipairs(row.guns) do
            if index>live then mark('unbound',row.id,index) end
        end`:'for _,index in ipairs(row.guns) do bind(row,index) end'
  const rows=actors.map(({id,x,z,dx,dz,heading,route,mounts})=>{
    const angle=heading*Math.PI/360
    const extra=probe?',route={'+route.join(',')+'},guns={'+mounts.map(m=>m.index).join(',')+'}':''
    return `        {key='${id}',x=${x},z=${z},tx=${x+dx},tz=${z+dz},qy=${Math.sin(angle)},w=${Math.cos(angle)}${extra}},`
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
end${probe?diagnostics(cap-1,air,ground,strike,entry,cloak,precision):observation?.observer??''}
local function place(key,army,x,z,qy,w,fire)
    ${submerged?`local sub=army==1 and key~='${power}'
    local y=sub and 8 or (army==2 and 12 or 16)
    local u=CreateUnit(key,army,x,y,z,0,qy,0,w,sub and 'Sub' or (army==2 and 'Water' or 'Land'))`:coastal&&air?`local ship=army==1 and key~='${power}'
    local y=ship and 12 or (army==2 and 25 or 16)
    local layer=ship and 'Water' or (army==2 and 'Air' or 'Land')
    local u=CreateUnit(key,army,x,y,z,0,qy,0,w,layer)`:coastal?`local water=key~='${power}'
    local y=water and 12 or 16
    local u=CreateUnit(key,army,x,y,z,0,qy,0,w,water and 'Water' or 'Land')`:strike?`local flying=${air?'': 'army==1 and '}key~='${power}'
    local y=flying and 25 or ${strike.water?'(army==2 and 12 or 16)':'16'}
    local u=CreateUnit(key,army,x,y,z,0,qy,0,w,flying and 'Air' or ${strike.water?"(army==2 and 'Water' or 'Land')":"'Land'"})`:air?`local y=army==2 and 25 or 16
    local layer=army==2 and 'Air' or 'Land'
    local u=CreateUnit(key,army,x,y,z,0,qy,0,w,layer)`:"local u=CreateUnit(key,army,x,16,z,0,qy,0,w,'Land')"}
    u:SetFireState(fire)
    mark('spawn',u:GetEntityId(),key,army,x,${air||strike||coastal?'y':16},z,w,0,qy,0,fire,u:GetHealth())
    return u
end
local function run()
    WaitTicks(5)
    local rows={
${rows.join('\n')}
    }
    place('${power}',1,24,124,0,1,'1')${support?support.map(s=>`
    place('${s.id}',1,${s.x},${s.z},0,1,'1')`).join(''):''}
    for _,row in ipairs(rows) do
        row.actor=place(${entry?`'${entry}'`:'row.key'},1,row.x,row.z,row.qy,row.w,'${ground?1:2}')
        row.id=row.actor:GetEntityId()${observation?.bind??''}${coastal?`
        mark('layer',row.id,row.actor:GetCurrentLayer())`:''}${entry?followDeployment:''}${probe?`
        row.count=row.actor:GetBoneCount()
        ${bindings}`:''}
    end${nanite?`
    local actor=rows[1].actor
    local brain=GetArmyBrain(1)
    brain:GiveStorage('MASS',2000)
    brain:GiveStorage('ENERGY',50000)
    brain:GiveResource('MASS',2000)
    brain:GiveResource('ENERGY',50000)
    mark('fund',rows[1].id,2000,50000)`:''}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()${cloak?scoutCommands(cloak):''}${precision?selectMode(precision):''}${nanite?`
        if t==20 then
            mark('task',rows[1].id,'${nanite}','NaniteMissileSystem')${nanite==='issue'?`
            IssueScript({actor},{TaskName='EnhanceTask',Enhancement='NaniteMissileSystem'})`:''}
        end
        if ${work.map(t=>'t=='+t).join(' or ')} then
            mark('upgrade',rows[1].id,not not actor:HasEnhancement('NaniteMissileSystem'),actor:GetWorkProgress())
        end`:''}
        if t==${start} then
            for _,row in ipairs(rows) do
                row.enemy=place('${enemy}',2,row.tx,row.tz,0,1,'1')
                row.target=row.enemy:GetEntityId()${coastal||strike?.water?`
                mark('layer',row.target,row.enemy:GetCurrentLayer())`:''}${air?`
                local x=row.x*2-row.tx
                IssueMove({row.enemy},{x,25,row.tz})
                mark('cross',row.target,x,25,row.tz)`:''}
            end
        end
        ${ground?`if t==${ground.order} then
            local row=rows[1]${entry?`\n            mark('layer',row.id,row.actor:GetCurrentLayer())`:''}
            row.actor:SetFireState('2')
            ${strike?.auto?"mark('automatic',row.id,row.target)":`mark('attack',row.id,row.target)
            IssueAttack({row.actor},row.enemy)`}
        end
        `:''}local check=${health.map(t=>'t=='+t).join(' or ')}
        for _,row in ipairs(rows) do
${observation?.sample??''}${probe&&cloak?scoutSample:''}${probe&&sniper(precision)?modeSample:''}            if check then
                local u=row.enemy
                if u:BeenDestroyed() then
                    mark('health',row.id,row.target,'-',true,true)
                else
                    mark('health',row.id,row.target,u:GetHealth(),u.Dead and true or false,false)
                end
            end${probe?`
${strike?flightObserver+'\n':''}            if t==${entry?6:5} or t==${start-1} or check${revisit?' or (t>=90 and t<=132)':''} then ${strike?'if not row.actor:BeenDestroyed() then pose(row,\'sample\',0) end':"pose(row,'sample',0)"} end`:''}${revisit?`
            if t==100 then
                if row.enemy:BeenDestroyed() or row.enemy.Dead then
                    mark('return',row.target,'lost',row.tx,25,row.tz)
                else
                    mark('return',row.target,'${revisit}',row.tx,25,row.tz)${revisit==='move'?`
                    IssueMove({row.enemy},{row.tx,25,row.tz})`:''}
                end
            end`:''}
        end
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for army=1,2 do
        local commander=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        commander:SetFireState('1')
    end
    ForkThread(run)
end
`
}
