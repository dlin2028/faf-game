import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sha256 } from '../files.mjs'
import { table } from './tables.mjs'
import { observeHelpers } from './mobile-helpers.mjs'

const fixture = name => new URL('../../spec/'+name+'.tsv',import.meta.url)
const pins = {
  builders:'db590a7d9d7fc66e6364b368eb3b763f9190488163df8c93f663b03effad12df',
  excluded:'408598941d17dd593bd69177dc71b2d5150675f0581d23fff1f2de0b8009f2d7',
  openings:'f1f290837a463212da9c989e1d557ae81ba8d4ddaba843132a83da7c8c5e8775'
}

function screened(name) {
  const path=fixture('reference/fixtures/T605/'+name)
  assert.equal(sha256(readFileSync(path)),pins[name],name)
  return table(path)
}

const radar={
  group:'11',lane:'4',id:'xel0209',product:'ueb3101',base:'xel0209',variant:'base',preset:'-',
  spawnXYZ:'148,16,96',siteXYZ:'152,16,96',rate5:'17.5',rate9:'17.5',range:'5',scaleBits:'3d4ccccd',
  slots:'0,6,8,14',parents:'-1,0,6,8',yawPitchAim:'0,6,0',altYPA:'-',origins:'14',helper:'-',opening:'-'
}
const list=s=>s==='-'?[]:s.split(',').map(Number)

function roster() {
  const builders=screened('builders'),excluded=screened('excluded'),openings=screened('openings')
  const edges=table(fixture('reference/fixtures/T306/build-options'))
  const expected=edges.filter(r=>r.buildId.endsWith('b1101')).map(r=>[r.id,r.buildId,r.evidence])
  const actual=builders.map(r=>[r.id,r.product,'T05']).concat(
    excluded.flatMap(r=>r.products.split(',').map(product=>[r.id,product,'extra'])))
  assert.deepEqual(actual.sort(),expected.sort())
  assert(edges.some(r=>r.id===radar.id&&r.buildId===radar.product&&r.evidence==='T05'))
  const models=new Map(table(fixture('v2/attachments/roster')).map(r=>[r.id,r]))
  const controls=Map.groupBy(table(fixture('v2/attachments/controls')),r=>r.key)
  const actions=table(fixture('v2/attachments/actions'))
  const prior=builders.filter(r=>r.pairedT598==='1')
  const lanes=[...builders.filter(r=>r.pairedT598==='0'),radar].map(r=>{
    const {id,product,base,scaleBits,helper}=r
    const {base:key,scaleBits:scale,model}=models.get(id)
    assert.deepEqual([key,scale],[base,scaleBits])
    const slots=list(r.slots), parents=list(r.parents)
    const route=slots.map((slot,i)=>{
      const p=controls.get(base)[slot]
      assert.deepEqual([+p.slot,+p.parent],[slot,parents[i]])
      assert(slot===0?p.parent==='-1':slots.slice(0,i).includes(+p.parent))
      return {slot,parent:+p.parent,selector:p.selector,localXYZ_WXYZ:p.XYZ_WXYZ}
    })
    const opening=openings.filter(row=>row.id===id)
    if(r.opening!=='-') {
      const clip=actions.find(a=>a.id===id&&a.group===r.opening)
      assert.deepEqual(opening.map(a=>[+a.slot,a.group,a.frames,a.secondsBits]),
        slots.map(slot=>[slot,clip.group,clip.frames,clip.secondsBits]))
    } else assert.equal(opening.length,0)
    return {group:+r.group,lane:+r.lane,id,product,base,spawn:list(r.spawnXYZ),site:list(r.siteXYZ),
      rate5:+r.rate5,rate9:+r.rate9,range:+r.range,model,scaleBits,route,origins:list(r.origins),
      arm:list(r.yawPitchAim),alternate:list(r.altYPA),helper,opening}
  })
  assert.equal(new Set(lanes.map(r=>r.id)).size,43)
  return {lanes,prior,excluded}
}

let rosterData
export const mobileRoster=()=>structuredClone(rosterData??=roster())

const pair=group=>[false,true].map(probe=>({
  id:'mobile-605-'+String(group).padStart(2,'0')+'-'+(probe?'p':'a'),
  kind:'mobileBuilders',field:'flat',group,probe
}))
const mobileBuilders=Array.from({length:11},(_,i)=>pair(i+1)).flat()
const mobileHelpers=pair(7).map(r=>({...r,id:r.id.replace('mobile-605','helpers-609'),helpers:true}))
export const mobileFamilies={mobileBuilders,mobilePilot:mobileBuilders.slice(0,2),mobileRest:mobileBuilders.slice(2),mobileHelpers}

export function mobileBuilder(options) {
  const {group,probe}=options
  assert(Number.isInteger(group)&&group>=1&&group<=11)
  assert.equal(typeof probe,'boolean')
  assert.deepEqual(options,(options.helpers?mobileHelpers:pair(group))[+probe])
  const lanes=mobileRoster().lanes.filter(r=>r.group===group)
  assert.deepEqual(lanes.map(r=>r.lane),group===1?[1,2,3]:[1,2,3,4])
  assert.equal(new Set(lanes.map(r=>r.product)).size,lanes.length)
  const supports=group<5?[{id:'urb1201',spawn:[56,16,104]}]:
    [96,116].map(z=>({id:'urb1301',spawn:[48,16,z]}))
  const plan={...options,seed:9821,cap:360,build:10,lanes,supports,pins:{...pins}}
  const script=scenario(plan)
  return {plan,script:options.helpers?observeHelpers(script,probe):script}
}

const watch=`
local function arm(a)
    if not a then return '-','-' end
    local ok,h,p=pcall(function() return a:GetHeadingPitch() end)
    if ok then return h,p end
    return 'error','error'
end
local function opening(a)
    if not a then return '-','-','-','-' end
    local ok,t,d,f,r=pcall(function()
        return a:GetAnimationTime(),a:GetAnimationDuration(),a:GetAnimationFraction(),a:GetRate()
    end)
    if ok then return t,d,f,r end
    return 'error','error','error','error'
end
local function observe(u,route)
    local id=u:GetEntityId()
    local x,y,z=u:GetPositionXYZ()
    local q=u:GetOrientation()
    mark('pose',id,x,y,z,q[4],q[1],q[2],q[3])
    local h,p=arm(u.BuildArmManipulator)
    local h2,p2=arm(u.BuildArm2Manipulator)
    local t,d,f,r=opening(u.BuildingOpenAnimManip)
    mark('clock',id,u:IsPaused(),h,p,h2,p2,t,d,f,r)
    for _,slot in ipairs(route) do
        if slot<u:GetBoneCount() then
            local a,b,c=u:GetPositionXYZ(slot)
            local i,j,k=u:GetBoneDirection(slot)
            mark('point',id,slot,a,b,c,i,j,k)
        else
            mark('point',id,slot,'-','-','-','-','-','-')
        end
    end
end`

function scenario({cap,build,lanes,supports,probe}) {
  const spawn=({id,spawn})=>`place('${id}',${spawn})`
  const inputs=lanes.map(l=>`        {u=${spawn(l)},product='${l.product}',site={${l.site}}${probe?',route={'+l.route.map(p=>p.slot)+'}':''}}`)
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
local function entity(u)
    return u and u:GetEntityId() or -1
end
local function place(key,x,y,z)
    local u=CreateUnit(key,1,x,y,z,0,0,0,1,'Land')
    u:SetFireState('1')
    local a,b,c=u:GetPositionXYZ()
    mark('spawn',entity(u),u:GetUnitId(),u:GetArmy(),a,b,c,u:GetBuildRate(),u:GetCurrentLayer())
    return u
end${probe?watch:''}
local function order(brain,i,l)
    local u=l.u
    local allowed=u:CanBuild(l.product)
    local valid=brain:CanBuildStructureAt(l.product,l.site)
    local rate=u:GetBuildRate()
    if allowed and valid then IssueBuildMobile({u},l.site,l.product,{},false) end
    mark('build',entity(u),i,l.product,l.site[1],l.site[2],l.site[3],rate,allowed,valid,allowed and valid)
end
local function sample(i,l,all)
    local u=l.u
    local count,product=0,false
    for _,v in ipairs(all) do
        if not v:BeenDestroyed() and v:GetUnitId()==l.product then
            count=count+1
            product=v
        end
    end
    local id,key,army,x,y,z,f,b,h,others=-1,'-',-1,'-','-','-','-','-','-','-'
    if count==1 then
        id,key,army=entity(product),product:GetUnitId(),product:GetArmy()
        x,y,z=product:GetPositionXYZ()
        f,b,h=product:GetFractionComplete(),product:IsBeingBuilt(),product:GetHealth()
        local shared={}
        for _,v in ipairs(all) do
            if v~=u and not v:BeenDestroyed() and entity(v:GetFocusUnit())==id then
                table.insert(shared,tostring(entity(v))..':'..v:GetUnitId())
            end
        end
        if table.getn(shared)>0 then others=table.concat(shared,',') end
    end
    mark('work',entity(u),i,u:GetBuildRate(),u:IsUnitState('Building'),entity(u:GetFocusUnit()),
        count,id,key,army,x,y,z,f,b,h,others)${probe?'\n    observe(u,l.route)':''}
end
local function run()
    WaitTicks(5)
    local brain=GetArmyBrain(1)
    local supplies={${supports.map(spawn)}}
    local lanes={
${inputs.join(',\n')}
    }
    while GetGameTick()<${cap-1} do
        if GetGameTick()==${build} then
            for i,l in ipairs(lanes) do order(brain,i,l) end
        end
        mark('bank',brain:GetEconomyStored('MASS'),brain:GetEconomyStored('ENERGY'),
            brain:GetEconomyIncome('MASS'),brain:GetEconomyIncome('ENERGY'),
            brain:GetEconomyUsage('MASS'),brain:GetEconomyUsage('ENERGY'))
        for _,u in ipairs(supplies) do
            mark('support',entity(u),u:BeenDestroyed() and -1 or u:GetHealth())
        end
        local all=brain:GetListOfUnits(categories.ALLUNITS,false,false)
        for i,l in ipairs(lanes) do sample(i,l,all) end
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
