import assert from 'node:assert/strict'
import { observeDamage } from './structure-points.mjs'
import { structurePointFields, structurePointProbes } from './structure-hits.mjs'

const times = {open:[15,20,23], reload:[60,65,83]}
export const launcherBandCases = Object.keys(times).flatMap(phase => [false,true].map(probe => ({
  id:'bands-646-'+phase+'-'+(probe?'p':'a'),kind:'launcherBands',phase,field:'flat',probe
})))
export const launcherFields = {
  ...structurePointFields,
  attack:'entity target',
  motion:'serial entity group t d f rate',
  muzzle:'entity shot target selector x y z',
  birth:'entity shot projectile x y z w qx qy qz vx vy vz',
  failed:'entity shot',
}
export const launcherProbes = [...structurePointProbes,'motion','muzzle','birth','failed']
const sensor = observeDamage('xel0306={-1,0,0,0,0,0,0,0,4,4,0,4,4,4}')+`
    local attached=CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,...)
        if active and open>0 then
            local w=u:GetWeapon(1)
            mark('motion',serial+1,u:GetEntityId(),313,clock(w.UnpackAnimator))
            mark('motion',serial+1,u:GetEntityId(),312,clock(w.Animator))
        end
        return attached(u,slot,unpack(arg))
    end
    local function bind(u)
        hook(u)
        local id=u:GetEntityId()
        local w=u:GetWeapon(1)
        local create=w.CreateProjectileForWeapon
        local shots=0
        w.CreateProjectileForWeapon=function(self,selector,...)
            if not active then return create(self,selector,unpack(arg)) end
            shots=shots+1
            local x,y,z=u:GetPositionXYZ(selector)
            local target=self:GetCurrentTarget()
            mark('muzzle',id,shots,target and target:GetEntityId() or -1,selector,x,y,z)
            local function record(...)
                local p=arg[1]
                if p and not p:BeenDestroyed() then
                    local px,py,pz=p:GetPositionXYZ()
                    local q=p:GetOrientation()
                    local vx,vy,vz=p:GetVelocity()
                    mark('birth',id,shots,p:GetEntityId(),px,py,pz,q[4],q[1],q[2],q[3],vx,vy,vz)
                else
                    mark('failed',id,shots)
                end
                return unpack(arg)
            end
            return record(create(self,selector,unpack(arg)))
        end
    end`

export function launcherBands(options){
  assert.deepEqual(options,launcherBandCases.find(t=>t.id===options.id))
  const {phase,probe}=options
  const [a,b,c]=times[phase]
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local data={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(data,tostring(v))
    end
    LOG(table.concat(data,'|'))
end
local function run(source)
    WaitTicks(5)
    local active=true
    local lanes={}
    local amounts={[${a}]=510,[${b}]=425,[${c}]=425}${probe?sensor:''}
    local function new(i,id,army,x,z)
        local u=CreateUnit(id,army,x,16,z,0,0,0,1,'Land')
        u:SetFireState('1')
        mark('spawn',i,u:GetEntityId(),id,x,16,z,u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())
        return u
    end
    for i=0,19 do
        local x=18+i*11
        local gun=new(i,'xel0306',1,x,64)
        local target=new(i,'ueb1301',2,x,112)
        new(i,'uel0105',1,x-6,106)
        table.insert(lanes,{gun,target})${probe?'\n        bind(gun)':''}
    end
    local function status(u)
        mark('unit',u:GetEntityId(),u:GetHealth(),u:GetCurrentLayer(),u:GetFractionComplete(),not not u.Dead)
    end
    while GetGameTick()<99 do
        local t=GetGameTick()
        if t==8 or amounts[t] then
            for _,row in ipairs(lanes) do
                local u,target=row[1],row[2]
                if t==8 then
                    u:SetFireState('2')
                    IssueAttack({u},target)
                    mark('attack',u:GetEntityId(),target:GetEntityId())
                else
                    mark('hit',u:GetEntityId(),source:GetEntityId(),amounts[t],u:GetHealth())
                    Damage(source,u:GetPosition(),u,amounts[t],'Normal')
                    status(u)
                end
            end
        end
        WaitTicks(1)
    end
    active=false
    for _,row in ipairs(lanes) do status(row[1]) end
    mark('end')
end
function OnStart()
    local source
    for i=1,2 do
        source=GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]
        source:SetFireState('1')
    end
    ForkThread(run,source)
end
`
  return {plan:{...options,cap:100},script}
}

function chain(slot){
  assert(Number.isInteger(slot) && slot>=0 && slot<14)
  return slot===0 ? [0] : [8,9,11,12,13].includes(slot) ? [0,4,slot] : [0,slot]
}

export function inspectLauncherBands(job, rows){
  const plan = launcherBandCases.find(t=>t.id===job.id)
  assert(plan && job.phase===plan.phase && job.probe===plan.probe && job.cap===100)
  const owners=new Map(), trace=new Map(), guns=[], marks=[], orders=[], targets=[]
  const shots=[], births=[], calls=[], groups=[], hp=[], reads=[], pending=[]
  let state, current, count=0, index=0
  for(const [i,{tick,marker}] of rows.entries()){
    const [stage,...a]=marker.split('|')
    const t=+tick,[x,y,z]=a
    assert(Object.hasOwn(launcherFields,stage),stage)
    assert.equal(a.length,launcherFields[stage].split(' ').filter(Boolean).length,stage)
    if(!job.probe)assert(!launcherProbes.includes(stage))
    if(stage==='spawn'){
      const k=owners.size%3, lane=Math.floor(owners.size/3)
      assert.equal(t,5)
      assert.equal(+x,lane)
      assert(!owners.has(y))
      assert.deepEqual([z,+a[3],+a[4],+a[5]],
        [['xel0306','ueb1301','uel0105'][k],18+11*lane-(k===2?6:0),16,[64,112,106][k]])
      owners.set(y,z)
      if(k===0){guns.push(y);assert.deepEqual(a.slice(6),['1700','14','Land'])}
      if(k===1)targets.push(y)
    } else if(stage==='attack'){
      orders.push([t,x,y])
    } else if(stage==='hit'){
      marks.push([t,x,+z])
    } else if(stage==='unit'){
      assert.equal(a[4],'false')
      hp.push([t,x,+y])
    } else if(stage==='group'){
      assert(!state)
      assert.equal(+x,groups.length+1)
      assert(guns.includes(y))
      state={tick:t,n:+x,entity:y,draws:[],slots:[]}
    } else if(stage==='draw'){
      assert.equal(+x,++count)
      if(+y){
        assert.equal(state.n,+y)
        state.draws.push([+z,+a[3],+a[4]])
      }
    } else if(stage==='motion'){
      assert.equal(+x,calls.length+1)
      assert.equal(y,state.entity)
      pending.push({group:+z,time:a[3],duration:a[4],fraction:a[5],rate:a[6]})
    } else if(stage==='effect'){
      assert.deepEqual([+x,+y,z,a[3],a[4]],[calls.length+1,state.n,state.entity,'xel0306','number'])
      assert.deepEqual(pending.map(q=>q.group),[313,312])
      current={serial:+x,entity:z,slot:+a[5],tick:t,group:state.n,tracks:pending.splice(0),path:[]}
      calls.push(current)
      state.slots.push(current.slot)
    } else if(stage==='point'){
      assert.equal(+x,current.serial)
      assert.equal(t,current.tick)
      current.path.push(+y)
      trace.set(i,{entity:current.entity,slot:+y,input:current})
    } else if(stage==='close'){
      assert.equal(state.n,+x)
      assert.deepEqual(state.draws.map(d=>d.slice(0,2)),[[1,2],[1,14]])
      const slot=state.draws[1][2]-1
      assert(state.slots.length&&state.slots.every(v=>v===slot))
      groups.push({tick:t,entity:state.entity,slot,count:state.slots.length})
      state=null
    } else if(stage==='muzzle'){
      assert(guns.includes(x))
      assert(targets.includes(z))
      shots.push([t,x,+y,z,a[3]])
      trace.set(i,{entity:x,input:{target:z,selector:a[3],shot:+y}})
    } else if(stage==='birth'){
      births.push([t,x,+y])
      reads.push(z)
      trace.set(i,{entity:x,input:{shot:+y,projectile:z}})
    } else if(['failed','missing','gone'].includes(stage))assert.fail(stage+' at '+t)
  }
  assert.equal(owners.size,60)
  assert.deepEqual(orders,guns.map((g,i)=>[8,g,targets[i]]))
  const hits=times[job.phase]
  assert.deepEqual(marks,hits.flatMap((t,i)=>guns.map(g=>[t,g,i?425:510])))
  assert.deepEqual(hp.map(([t,g])=>[t,g]),[...hits,99].flatMap(t=>guns.map(g=>[t,g])))
  assert.deepEqual([+rows.at(-1).tick,rows.at(-1).marker],[99,'end'])
  if(job.probe){
    assert(!state&&!pending.length)
    assert.deepEqual(groups.map(r=>[r.tick,r.entity]),marks.map(([t,g])=>[t,g]))
    for(const call of calls)assert.deepEqual(call.path,chain(call.slot))
    assert.deepEqual(shots.map(r=>r.slice(0,3)),births)
    assert.equal(new Set(reads).size,60)
    for(const g of guns)assert.deepEqual(births.filter(r=>r[1]===g).map(r=>r[2]),[1,2,3])
  }
  return {owners,describe:i=>trace.get(i),summary:{groups,calls,shots,births,draws:count}}
}

export function activateLauncherBands(job,events,add){
  add('xel0306','damage','hit',job.phase+' repeated damage')
  if(!job.probe)return
  for(const [key,stats] of Object.entries(events.points)){
    const slot=key.split('/')[1]
    add('xel0306','attachment','point',job.phase+' path slot '+slot,stats)
  }
  for(const kind of ['muzzle','birth'])add('xel0306','weapons',kind,job.phase+' salvo',events.byStage[kind]??null)
}
