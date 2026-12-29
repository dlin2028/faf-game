import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

function rows(name) {
  const text=readFileSync(new URL('../../spec/reference/fixtures/T405/'+name+'.tsv',import.meta.url),'utf8')
  const [header,...body]=text.trimEnd().split(/\r?\n/)
  const keys=header.split('\t')
  return body.map(line=>{
    const values=line.split('\t')
    assert.equal(keys.length,values.length)
    return Object.fromEntries(keys.map((k,i)=>[k,values[i]]))
  })
}

const watches=Map.groupBy(rows('watch'),r=>r.id)
const anchors=Map.groupBy(rows('anchors'),r=>r.id)
const locations=[[15,134],[16,134],[18,128],[17,140]]
const turns=[[0,1],[Math.SQRT1_2,Math.SQRT1_2],[1,0],[-Math.SQRT1_2,Math.SQRT1_2]]
export const crashCases=locations.flatMap((_,heading)=>[...watches.keys()].flatMap(unit=>
  [false,true].map(probe=>({
    id:'crash405-'+unit+'-'+heading+'-'+(probe?'p':'a'),kind:'crash',
    seed:405,unit,field:'beach',heading,probe
  }))))

export const crashContact=crashCases.filter(r=>r.heading===2).map(r=>({
  ...r,id:r.id.replace('crash405-','contact405-'),pilotSite:true
}))

export function crash({unit,seed,field,heading,probe,pilotSite=false}) {
  assert(watches.has(unit)&&field==='beach'&&seed===405)
  assert(Number.isInteger(heading)&&heading>=0&&heading<locations.length)
  assert.equal(typeof probe,'boolean')
  const controls=new Map(anchors.get(unit).map(t=>[+t.slot,t]))
  const routes=watches.get(unit).map((r,i)=>{
    const path=r.path.split(',').map(Number)
    assert.equal(+r.order,i+1)
    assert.equal(+r.slot,path.at(-1))
    assert.equal(r.sim94SelectorSlot,r.slot)
    for(const [k,slot] of path.entries()){
      assert.equal(+controls.get(slot).parent,path[k-1]??-1)
      assert(slot>=0&&(!k||slot>path[k-1]))
    }
    return {slot:+r.slot,selector:r.selector,path}
  })
  const slots=[...new Set(routes.flatMap(r=>r.path))]
  assert(typeof pilotSite==='boolean' && (!pilotSite || heading===2))
  const [y,z]=locations[pilotSite?0:heading], [qy,qw]=turns[heading]
  const plan={kind:'crash',seed,unit,field,heading,probe,x:128,y,z,at:5,cap:100,routes,slots}
  if(pilotSite)plan.pilotSite=true
  const observer=probe?`
    local original=unit.OnAnimTerrainCollision
    unit.OnAnimTerrainCollision=function(self,...)
        local a,b,c=self:GetPositionXYZ()
        mark('collision',id,arg[1],a,b,c)
        return original(self,unpack(arg))
    end
    local function sample()
        local x,y,z=unit:GetPositionXYZ()
        local q=unit:GetOrientation()
        mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
        for _,slot in ipairs({${slots.join(',')}}) do
            local a,b,c=unit:GetPositionXYZ(slot)
            local i,j,k=unit:GetBoneDirection(slot)
            mark('point',id,slot,a,b,c,i,j,k,GetTerrainHeight(a,c))
        end
    end
    sample()`:''
  const script=`local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function mark(kind,...)
    local row={'DIFF',tostring(GetGameTick()),kind}
    for _,value in ipairs(arg) do
        if type(value)=='number' then value=string.format('%.17g',value) end
        table.insert(row,tostring(value))
    end
    LOG(table.concat(row,'|'))
end
local function run()
    WaitTicks(${plan.at})
    local unit=CreateUnit('${unit}',1,${plan.x},${y},${z},0,${qy},0,${qw},'Air')
    unit:SetFireState('1')
    local id=unit:GetEntityId()
    local a,b,c=unit:GetPositionXYZ()
    mark('spawn',id,'${unit}',unit:GetCurrentLayer(),a,b,c,GetTerrainHeight(a,c))${observer}
    mark('kill',id)
    unit:Kill()
    local gone=false
    while GetGameTick()<${plan.cap-1} do
        WaitTicks(1)
        if not gone then
            if unit:BeenDestroyed() then
                mark('gone',id)
                gone=true${probe?'\n            else\n                sample()':''}
            end
        end
    end
    if not gone then mark('present',id) end
    mark('end')
end
function OnStart()
    for army=1,2 do
        local acu=GetArmyBrain(army):GetListOfUnits(categories.COMMAND,false,true)[1]
        acu:SetFireState('1')
    end
    ForkThread(run)
end
`
  return {plan,script}
}
