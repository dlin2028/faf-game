import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import {crossing,shoreCases,rearFields} from './rear.mjs'

export const shoreTurnCases=[false,true].map(probe=>({
  id:'turn-701-'+(probe?'p':'a'),kind:'shoreTurn',field:'syrtis',probe
}))
const back=`        if tick==187 then
            IssueClearCommands({ship})
            IssueMove({ship},{451,27.1796875,610})
            mark('move',ship:GetEntityId(),451,27.1796875,610)
        end
`
export function shoreTurn(options){
  assert.deepEqual(options,shoreTurnCases.find(r=>r.id===options.id))
  const {probe}=options
  const base=crossing(shoreCases.find(r=>r.probe===probe)).script
  assert.equal(hash('sha256',base),probe?'421583e5b547f7edd5901ca7bbee8837d260d4937fb26fcf7fdf6cd9149f999a':'7fc0cf57e65055aad6d8498b6a7f51658dc3f5f18ba7f8d2db1653ad3c907b22')
  let script=base.replaceAll('<251','<519').replaceAll('>=251','>=519')
    .replace('        if math.mod',back+'        if math.mod')
    .replace('            if target then','            if target and not target:BeenDestroyed() then')
  if(probe) script=observe(script)
  return {plan:{...options,cap:520},script}
}

export const shoreTurnSlots=[0,7,19,23,25,44,12,22,24,43,2,14,33,3,15,34,4,16,35,6,18,40,8,20,41,10,21,42,1,13,31,32,9,29,11,30]
export const shoreTurnFields={
  ...rearFields,travel:'serial vx vy vz waiting walking switch',
  change:'serial method current previous',step:'serial method selector x y z',
  read:'serial selector x y z',effect:'serial family layer x y z kind suffix count'
}
export const shoreTurnProbes=Object.keys(shoreTurnFields).slice(5)
function observe(script){
  return script
    .replace('0,7,19,23,25,44,12,22,24,43',shoreTurnSlots.join(','))
    .replace('    local m=u.AnimManip',`    local vx,vy,vz=u:GetVelocity()
    mark('travel',n,vx,vy,vz,u.IsWaiting and 1 or 0,u.Walking and 1 or 0,u.SwitchAnims and 1 or 0)
    local m=u.AnimManip`)
    .replace('local shots={}',hooks+'local shots={}')
    .replace('    bind(ship,4,ship)',`    bind(ship,4,ship)
    bind(ship,1,ship)
    bind(ship,3,ship)
    listen(ship)`)
    .replace('        if target then pose(ship,0) follow() end','        pose(ship,0) follow()')
}
const hooks=`local function listen(u)
    local step=0
    local next=10000
    local function value(v)
        if v==nil then return '-' end
        local kind=type(v)
        if kind=='number' or kind=='string' or kind=='boolean' then return v end
        return kind
    end
    local function hook(name,contact)
        local fn=u[name]
        if not fn then return end
        u[name]=function(self,...)
            if GetGameTick()>=519 then return fn(self,unpack(arg)) end
            next=next+1
            local id=next
            if contact then
                mark('step',id,name,value(arg[1]),value(arg[2]),value(arg[3]),value(arg[4]))
            else
                mark('change',id,name,value(arg[1]),value(arg[2]))
            end
            pose(self,id)
            if not contact then return fn(self,unpack(arg)) end
            local previous=step
            step=id
            local function done(...)
                step=previous
                return unpack(arg)
            end
            return done(fn(self,unpack(arg)))
        end
    end
    hook('OnLayerChange',false)
    hook('OnMotionHorzEventChange',false)
    hook('OnTerrainTypeChange',false)
    hook('OnAnimCollision',true)
    hook('OnAnimTerrainCollision',true)
    hook('OnNotAnimTerrainCollision',true)
    local position=u.GetPosition
    u.GetPosition=function(self,...)
        local p=position(self,unpack(arg))
        if step~=0 then mark('read',step,value(arg[1]),p[1],p[2],p[3]) end
        return p
    end
    local effects=u.GetTerrainTypeEffects
    if effects then
        u.GetTerrainTypeEffects=function(...)
            local result=effects(unpack(arg))
            if step~=0 then
                local p=arg[3]
                mark('effect',step,value(arg[1]),value(arg[2]),p[1],p[2],p[3],value(arg[4]),value(arg[5]),table.getn(result))
            end
            return result
        end
    end
end
`
