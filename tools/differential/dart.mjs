import assert from 'node:assert/strict'
import { observeDamage } from './structure-points.mjs'
import { structurePointFields, structurePointProbes } from './structure-hits.mjs'

const schedules = {open:[15,19,23], reload:[63,72,81], reverse:[128,132,136]}
export const dartCases = Object.keys(schedules).flatMap(phase => [false,true].map(probe => ({
  id:'dart-644-'+phase+'-'+(probe?'p':'a'),kind:'dart',field:'flat',probe
})))
export const dartFields = {
  ...structurePointFields,
  order:'kind entity target',
  snapshot:'type index health pack salvo x y z w qx qy qz',
  track:'group t d f rate',
  slot:'index x y z fx fy fz',
  launch:'sequence type selector x y z',
  birth:'sequence entity x y z w qx qy qz vx vy vz',
  failed:'sequence',
}
export const dartProbes = [...structurePointProbes,'snapshot','track','slot','launch','birth','failed']
const parents = 'xel0306={-1,0,0,0,0,0,0,0,4,4,0,4,4,4}'
const instruments = observeDamage(parents)+`
    hook(gun)
    local w=gun:GetWeapon(1)
    local function sample(kind,n)
        local x,y,z=gun:GetPositionXYZ()
        local q=gun:GetOrientation()
        mark('snapshot',kind,n,gun:GetHealth(),tostring(w.WeaponPackState),w.CurrentSalvoNumber or '-',x,y,z,q[4],q[1],q[2],q[3])
        mark('track',313,clock(w.UnpackAnimator))
        mark('track',312,clock(w.Animator))
        for slot=0,13 do
            local a,b,c=gun:GetPositionXYZ(slot)
            local i,j,k=gun:GetBoneDirection(slot)
            mark('slot',slot,a,b,c,i,j,k)
        end
    end
    local attached=CreateAttachedEmitter
    _G.CreateAttachedEmitter=function(u,slot,...)
        if active and open>0 and u==gun then sample('damage',serial+1) end
        return attached(u,slot,unpack(arg))
    end
    local create=w.CreateProjectileForWeapon
    local shots=0
    w.CreateProjectileForWeapon=function(self,selector,...)
        if not active then return create(self,selector,unpack(arg)) end
        shots=shots+1
        local a,b,c=gun:GetPositionXYZ(selector)
        mark('launch',shots,type(selector),selector,a,b,c)
        sample('shot',shots)
        local function result(...)
            local p=arg[1]
            if p and not p:BeenDestroyed() then
                local x,y,z=p:GetPositionXYZ()
                local q=p:GetOrientation()
                local vx,vy,vz=p:GetVelocity()
                mark('birth',shots,p:GetEntityId(),x,y,z,q[4],q[1],q[2],q[3],vx,vy,vz)
            else
                mark('failed',shots)
            end
            return unpack(arg)
        end
        return result(create(self,selector,unpack(arg)))
    end`

export function dart(options) {
  const {id,probe} = options
  assert.deepEqual(options,dartCases.find(c=>c.id===id))
  const phase = id.split('-')[2]
  const [a,b,c] = schedules[phase]
  const script = `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local r={'DIFF',tostring(GetGameTick()),kind}
    for _,v in ipairs(arg) do
        if type(v)=='number' then v=string.format('%.17g',v) end
        table.insert(r,tostring(v))
    end
    LOG(table.concat(r,'|'))
end
local function run(source)
    WaitTicks(5)
    local active=true
    local function unit(n,id,army,x,z)
        local u=CreateUnit(id,army,x,16,z,0,0,0,1,'Land')
        u:SetFireState('1')
        mark('spawn',n,u:GetEntityId(),id,x,16,z,u:GetHealth(),u:GetBoneCount(),u:GetCurrentLayer())
        return u
    end
    local gun=unit(1,'xel0306',1,112,64)
    local target=unit(2,'ueb1301',2,112,112)
    unit(3,'uel0105',1,104,108)
    local id=gun:GetEntityId()
    local hits={[${a}]=510,[${b}]=425,[${c}]=425}${probe?instruments:''}
    local function attack()
        gun:SetFireState('2')
        IssueAttack({gun},target)
        mark('order','attack',id,target:GetEntityId())
    end
    local function status()
        mark('unit',id,gun:GetHealth(),gun:GetCurrentLayer(),gun:GetFractionComplete(),not not gun.Dead)
    end
    while GetGameTick()<199 do
        local t=GetGameTick()
        if t==8 then attack() end${phase==='reverse'?`
        if t==56 then
            mark('order','remove',id,target:GetEntityId())
            target:Destroy()
            gun:SetFireState('1')
            IssueStop({gun})
        end
        if t==132 then
            target=unit(4,'ueb1301',2,112,112)
            attack()
        end`:''}
        if hits[t] then
            mark('hit',id,source:GetEntityId(),hits[t],gun:GetHealth())
            Damage(source,gun:GetPosition(),gun,hits[t],'Normal')
            status()
        end${probe?"\n        sample('tick',t)":''}
        WaitTicks(1)
    end
    active=false
    status()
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
  return {plan:{...options,cap:200},script}
}

const sequence = Array.from({length:14},(_,i)=>i)

export function inspectDart(job,rows) {
  const {phase, times} = schedule(job)
  const reverse = phase === 'reverse'
  const owners = new Map(), trace = new Map()
  const hits=[], orders=[], launches=[], births=[], damage=[], ticks=[], spawns=[]
  const snapshots=[], points=[]
  let gun, snap, effect
  const checkSnapshot = () => {
    if (!snap) return
    assert.deepEqual(snap.slots,sequence)
    assert.deepEqual(snap.tracks.map(t=>t.group),[313,312])
    snapshots.push(snap)
  }
  for(const [i,{tick,marker}] of rows.entries()) {
    const t=+tick,[stage,...a]=marker.split('|')
    assert(Object.hasOwn(dartFields,stage),stage)
    assert.equal(a.length,dartFields[stage].split(' ').filter(Boolean).length,stage)
    if(!job.probe)assert(!dartProbes.includes(stage))
    const [x,y,z]=a
    if(stage==='spawn'){
      assert(!owners.has(y))
      if(!gun)gun=y
      owners.set(y,z)
      spawns.push([t,+x,z,+a[3],+a[4],+a[5]])
      if(y===gun)assert.deepEqual(a.slice(6),['1700','14','Land'])
    } else if(stage==='order'){
      assert.equal(y,gun)
      assert.equal(owners.get(z),'ueb1301')
      orders.push([t,x])
    } else if(stage==='hit'){
      assert.equal(x,gun)
      hits.push([t,+z])
    } else if(stage==='snapshot'){
      checkSnapshot()
      if(x==='tick'){assert.equal(+y,t);ticks.push(t)}
      else assert(['damage','shot'].includes(x))
      snap={tick:t,site:x,n:+y,tracks:[],slots:[]}
    } else if(stage==='track'){
      assert.equal(snap.tick,t)
      snap.tracks.push({group:+x,time:y,duration:z,fraction:a[3],rate:a[4]})
    } else if(stage==='slot'){
      assert.equal(snap.tick,t)
      snap.slots.push(+x)
      trace.set(i,{entity:gun,slot:+x,input:snap})
    } else if(stage==='effect'){
      assert.equal(z,gun)
      effect={tick:t,serial:+x,group:+y,slot:+a[5]}
      damage.push(effect)
    } else if(stage==='point'){
      assert.equal(effect.serial,+x)
      points.push([+x,+y])
      trace.set(i,{entity:gun,slot:+y,input:effect})
    } else if(stage==='launch'){
      launches.push([t,+x,z])
      trace.set(i,{entity:gun,input:{shot:+x,selector:z}})
    } else if(stage==='birth'){
      births.push([t,+x])
      trace.set(i,{entity:gun,input:{shot:+x,projectile:y}})
    } else if(['missing','gone','failed'].includes(stage)){
      assert.fail(stage+' at '+t)
    }
  }
  checkSnapshot()
  const expected=[[5,1,'xel0306',112,16,64],[5,2,'ueb1301',112,16,112],[5,3,'uel0105',104,16,108]]
  if(reverse)expected.push([132,4,'ueb1301',112,16,112])
  assert.deepEqual(spawns,expected)
  assert.deepEqual(orders,reverse?[[8,'attack'],[56,'remove'],[132,'attack']]:[[8,'attack']])
  assert.deepEqual(hits,times.map((t,i)=>[t,i?425:510]))
  assert.equal(job.cap,200)
  assert.deepEqual([+rows.at(-1).tick,rows.at(-1).marker],[199,'end'])
  if(job.probe){
    assert.deepEqual(ticks,Array.from({length:194},(_,i)=>5+i))
    const shots = [36,46,56,...(reverse?[153,163,173]:[136,146,156])]
    assert.deepEqual(births,shots.map((t,i)=>[t,i+1]))
    assert.deepEqual(launches.map(r=>r.slice(0,2)),births)
    assert.deepEqual(snapshots.filter(s=>s.site==='shot').map(s=>[s.tick,s.n]),births)
    assert.deepEqual(snapshots.filter(s=>s.site==='damage').map(s=>[s.tick,s.n]),damage.map(s=>[s.tick,s.serial]))
    assert(damage.length>0)
    for(const {slot,serial} of damage)assert(points.some(([n,k])=>n===serial&&k===slot))
  }
  return {owners,describe:i=>trace.get(i),summary:{phase,births,launches,damage,frames:snapshots.length}}
}

export function schedule(job){
  const phase=job.id.split('-')[2]
  assert(dartCases.some(c=>c.id===job.id&&c.probe===job.probe))
  return {phase,times:schedules[phase]}
}

export function activateDart(job,events,add){
  const {phase}=schedule(job)
  add('xel0306','damage','hit',phase+' damage')
  if(!job.probe)return
  for(const k of sequence)add('xel0306','attachment','slot',phase+' slot '+k,events.points['xel0306/'+k]??null)
  for(const stage of ['launch','birth'])add('xel0306','weapons',stage,phase+' salvo',events.byStage[stage]??null)
}
