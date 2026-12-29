import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export function inputs(file,trial=347) {
  const base=trial==='v2' ? 'v2/attachments/' : 'reference/fixtures/T'+trial+'/'
  const url = new URL('../../spec/'+base+file+'.tsv', import.meta.url)
  const [header,...rows] = readFileSync(url,'utf8').trimEnd().split(/\r?\n/)
  const keys = header.split('\t')
  return rows.map(line=>{
    const values = line.split('\t')
    assert.equal(values.length,keys.length)
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}

const drivers = Map.groupBy(inputs('drivers'),r=>r.test)
const routes = Map.groupBy(inputs('routes'),r=>r.id)
drivers.set('beach',inputs('drivers',348).map((row,i)=>{
  const base=drivers.get('shore')[i]
  assert.equal(row.id,base.id)
  return {...base,...row,test:'beach',field:'beach',x1:row.x,x2:row.x}
}))
export const beachCases = [false,true].map(probe=>({
  id:'crossings-beach-'+(probe?'p':'a'),kind:'crossings',subject:'beach',field:'beach',probe,
}))
export const crossingCases = ['watch-flat','watch-slope','shore'].flatMap(subject =>
  [false,true].map(probe=>({
    id:'crossings-'+subject+'-'+(probe?'p':'a'), kind:'crossings',subject,
    field:drivers.get(subject)[0].field,probe,
  })))

function actor(r) {
  const route = r.route.split(',').map(Number)
  const slots = r.terminals.split(',').map(slot=>{
    const hits = routes.get(r.id).filter(q=>q.slot===slot &&
      (r.role==='foot' ? q.role==='foot' : q.role.startsWith('movement-effects-')))
    const [hit] = hits
    assert(hit && hits.every(q=>q.chain===hit.chain && q.selector===hit.selector))
    return {name:hit.selector,slot:+slot,chain:hit.chain.split('>').map(Number)}
  })
  assert.deepEqual([...new Set(slots.flatMap(s=>s.chain))],route)
  const orders = [
    [+r.moveTick,'move',+r.x1,+r.z1],
    [+r.replaceTick,'replace',+r.x2,+r.z2],
    [+r.stopTick,'stop'],
  ]
  return {id:r.id,model:r.model,scaleBits:r.scaleBits,x:+r.x,z:+r.z,role:r.role,slots,route,orders}
}

export function crossings({subject,probe,field}) {
  const rows = drivers.get(subject)
  const cap=subject==='beach'?365:300
  assert(rows?.length===4 && rows.every(r=>r.field===field && +r.cap===cap))
  assert.equal(typeof probe,'boolean')
  const plan = {kind:'crossings',subject,field,probe,cap,actors:rows.map(actor)}
  return {plan,script:script(plan)}
}

const observers = `
local function value(v)
    if v==nil then return '-' end
    local kind=type(v)
    if kind=='string' or kind=='number' or kind=='boolean' then return v end
    return kind
end
local function listen(u,id,event,point)
    local original=u[event]
    if not original then return end
    u[event]=function(self,...)
        if point then
            mark('contact',id,event,arg[1],arg[2],arg[3],arg[4])
        else
            mark('change',id,event,value(arg[1]),value(arg[2]))
        end
        return original(self,unpack(arg))
    end
end
local function install(u)
    local id=u:GetEntityId()
    listen(u,id,'OnAnimCollision',true)
    listen(u,id,'OnAnimTerrainCollision',true)
    listen(u,id,'OnNotAnimTerrainCollision',true)
    listen(u,id,'OnMotionHorzEventChange')
    listen(u,id,'OnLayerChange')
    listen(u,id,'OnTerrainTypeChange')
end
local function sample(u,slots)
    local id=u:GetEntityId()
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    local motion=u:IsUnitState('Moving')
    mark('body',id,x,y,z,q[4],q[1],q[2],q[3],motion,u:GetCurrentLayer(),
        GetTerrainHeight(x,z),GetSurfaceHeight(x,z))
    local a=u.Animator
    local seconds,rate,duration='-','-','-'
    if a and a.GetAnimationTime then
        local ok,t,r,d=pcall(function()
            return a:GetAnimationTime(),a:GetRate(),a:GetAnimationDuration()
        end)
        if ok and t and r and d then seconds,rate,duration=t,r,d end
    end
    mark('clock',id,seconds,rate,duration)
    local e=u:GetCollisionExtents()
    mark('bounds',id,e.Min[1],e.Min[2],e.Min[3],e.Max[1],e.Max[2],e.Max[3])
    for _,slot in ipairs(slots) do
        local a,b,c=u:GetPositionXYZ(slot)
        local i,j,k=u:GetBoneDirection(slot)
        mark('point',id,slot,a,b,c,i,j,k)
    end
end
`

export function script({actors,probe,cap}) {
  const spawn=[], samples=[], orders=[]
  for (const [i,a] of actors.entries()) {
    const u='u'+i, id=u+':GetEntityId()'
    spawn.push(`    local ${u}=CreateUnit('${a.id}',1,${a.x},16,${a.z},0,0,0,1,'Land')
    ${u}:SetFireState('1')
    mark('spawn',${id},'${a.id}',${a.x},16,${a.z})`)
    if (probe) {
      spawn.push(`    install(${u})`)
      samples.push(`        sample(${u},{${a.route}})`)
    }
    for (const [tick,op,x,z] of a.orders) {
      const height=z>=144 ? 'GetSurfaceHeight' : 'GetTerrainHeight'
      const issue=op==='stop' ? `mark('stop',${id})
            IssueStop({${u}})` : `local y=${height}(${x},${z})
            mark('${op}',${id},${x},y,${z})
            IssueMove({${u}},{${x},y,${z}})`
      orders.push(`        if t==${tick} then
            mark('clear',${id})
            IssueClearCommands({${u}})
            ${issue}
        end`)
    }
  }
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
${probe ? observers : ''}local function run()
    WaitTicks(5)
${spawn.join('\n')}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
${[...samples,...orders].join('\n')}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for i=1,2 do
        GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
