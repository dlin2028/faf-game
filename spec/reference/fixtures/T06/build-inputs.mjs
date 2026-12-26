import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join, resolve } from 'node:path'

if (process.argv.length !== 3) throw Error('Supply a new directory for the generated inputs')
const root = resolve(process.argv[2])
const reference = resolve(import.meta.dirname, '..')
const input = (name) => fs.readFileSync(join(reference, name), 'utf8')
const settings = JSON.parse(input('T01/settings.json'))
const all = Object.fromEntries(settings.options.map(s => [s.key, s.default]))
const table = (name) => input(name).trim().split(/\r?\n/).slice(1).map(line => line.split('\t'))
const ids = table('T02/registry.tsv').filter(row => row[1] === 'unit').map(row => row[2])
const outputs = table('T05/category-candidates.tsv').map(row => row[1])
const allowed = Object.fromEntries(outputs.map(id => [id, true]))
assert.equal(settings.revision, 3840)
assert.equal(ids.length, 675)
assert.equal(Object.keys(allowed).length, 425)
assert(outputs.every(id => ids.includes(id)))
fs.mkdirSync(root)

function encode(value) {
  if (typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '{' + value.map(encode).join(',') + '}'
  const entries = Object.entries(value).map(([k,v]) => {
    const key = /^\d+$/.test(k) ? k : JSON.stringify(k)
    return '[' + key + ']=' + encode(v)
  })
  return '{' + entries.join(',') + '}'
}

function terrain() {
  const size = 256
  const points = (size + 1) ** 2
  const chunks = []
  function zeros(length) {
    const buf = Buffer.alloc(length)
    chunks.push(buf)
    return buf
  }
  const u32 = n => zeros(4).writeUInt32LE(n)
  const f32 = n => zeros(4).writeFloatLE(n)
  u32(0x1a70614d)
  u32(2)
  u32(0xbeeffeed)
  u32(2)
  f32(size)
  f32(size)
  zeros(10)
  u32(60)
  u32(size)
  u32(size)
  f32(1/128)
  const heights = zeros(2 * points)
  for (let i = 0; i < points; i++) {
    const z = Math.floor(i / (size + 1))
    heights.writeUInt16LE(128 * (z >= 144 ? 4 : 16), i * 2)
  }
  zeros(8 + 23 * 4)
  zeros(1)[0] = 1
  f32(12)
  f32(8)
  f32(5)
  zeros(20*4 + 2 + 4*4 + 4*9 + 4)
  zeros(28 + 19*5 + 12 + 4 + 12 + 12)
  zeros(3 * (size/2) ** 2)
  zeros(size ** 2).fill(1)
  zeros(64 + 2 + 4 + 3 + 16 + 1 + 4 + 80 + 4 + 4)
  return Buffer.concat(chunks)
}

const boot=String.raw`local util=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
  util.InitializeArmies()
end
local function report(...)
  local result = 'LAB'
  for k,v in ipairs(arg) do result=result..'|'..tostring(v) end
  LOG(result)
end
local function menu(unit)
  local choices={}
  for _,id in ipairs(${encode(ids)}) do
    if unit:CanBuild(id) then table.insert(choices,id) end
  end
  report("menu",GetGameTick(),unit:GetUnitId(),unit:GetCurrentLayer(),table.getn(choices),table.concat(choices,','))
  return choices
end
local function leader(i)
  return GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]
end
`

const prefix = '/maps/creationlab/creationlab'
function emit(name, script, {seats=[1,2,3,4], options={}, starts=[[48,48],[208,48],[48,208],[208,208]], extras=[]}={}) {
  const path = join(root,name)
  const original = name === 'start1'
  const terrainPath = original ? '/maps/SCMP_012/SCMP_012.scmap' : prefix + '.scmap'
  fs.mkdirSync(join(path,'map'), {recursive:true})
  const players={}, armies=[], markers=[], save=[]
  seats.forEach((faction,k)=>{
    const i=k+1,id='ARMY_'+i
    armies.push(id)
    players[i]={PlayerName:'Test'+i,Human:false,Civilian:false,AIPersonality:'easy',Faction:faction,Team:i+1,StartSpot:i,Ready:true,PlayerColor:i,ArmyColor:i,MEAN:1500,DEV:500,PL:1000,NG:100,DIV:'',Country:'',Clan:'',BadMap:false}
    const [x,z]=starts[k]
    markers.push(id+'={type=STRING("Blank Marker"),position=VECTOR3('+x+',16,'+z+'),orientation=VECTOR3(0,0,0)}')
    save.push(id+'={personality="",plans="",color=0,faction=0,Economy={mass=0,energy=0},Alliances={},Units=GROUP{orders="",platoon="",Units={INITIAL=GROUP{orders="",platoon="",Units={}}}},PlatoonBuilders={next_platoon_builder_id="0",Builders={}}}')
  })
  markers.push(...extras)
  const match={GameMods:{},Observers:{},GameOptions:{...all,...options,ScenarioFile:prefix+'_scenario.lua'},PlayerOptions:players}
  const info={name:'Creation Lab',description:'Unit tests',preview:'',map_version:1,type:'skirmish',starts:true,size:[256,256],map:terrainPath,save:prefix+'_save.lua',script:prefix+'_script.lua',reclaim:[0,0],norushradius:36,Configurations:{standard:{teams:[{name:'FFA',armies}],customprops:{}}}}
  const saveLua='Scenario={MasterChain={_MASTERCHAIN_={Markers={'+markers.join(',')+'}}},Armies={'+save.join(',')+'},Areas={},Chains={},Props={},Orders={},Platoons={},next_area_id="1",next_queue_id="1",next_platoon_id="1",next_army_id="'+(seats.length+1)+'",next_group_id="0",next_unit_id="0"}'
  const put = (file, content) => fs.writeFileSync(join(path,file), content, {flag:'wx'})
  if (!original) put('map/creationlab.scmap',terrain())
  const prelude = original ? boot.replace('  return choices\n','') : boot
  put('map/creationlab_scenario.lua','version=3\nScenarioInfo='+encode(info)+'\n')
  put('map/creationlab_save.lua',saveLua)
  put('map/creationlab_script.lua',prelude+script)
  put('match.lua','MatchSeed=9821\nMatchConfig='+encode(match)+'\n')
}

emit('start1',`
function OnStart(self)
  report('start')
  for i=1,4 do
    local u=leader(i)
    if u then menu(u) else report("missing",i) end
  end
  report('end')
end`)

const markers=['["Mass 01"]={type=STRING("Mass"),position=VECTOR3(16.5,16,132.5),orientation=VECTOR3(0,0,0),resource=BOOLEAN(true),size=FLOAT(1),amount=FLOAT(100)}','["Hydrocarbon 02"]={type=STRING("Hydrocarbon"),position=VECTOR3(48.5,16,132.5),orientation=VECTOR3(0,0,0),resource=BOOLEAN(true),size=FLOAT(3),amount=FLOAT(100)}']
emit('resource1',`
function OnStart(self)
  local b=GetArmyBrain(1)
  CreateResourceDeposit("Mass",80.5,16,132.5,1)
  CreateResourceDeposit("Hydrocarbon",112.5,16,132.5,3)
  local function sites()
    for j=0,4 do
      for d=-1,1,0.5 do
        local x=16.5+j*32+d
        local z=132.5+d
        report("site",GetGameTick(),j,d,b:CanBuildStructureAt("ueb1101",{x,16,z}),b:CanBuildStructureAt("ueb1103",{x,16,z}),b:CanBuildStructureAt("ueb1102",{x,16,z}))
      end
    end
  end
  sites()
  ForkThread(function() WaitTicks(5) sites() end)
end`,{seats:[1],options:{Victory:'sandbox'},starts:[[8,8]],extras:markers})

const extras=[]
for(let i=0;i<7;i++){
 const kind=i<5?'Mass':'Hydrocarbon'
 extras.push('["'+kind+' 0'+i+'"]={type=STRING("'+kind+'"),position=VECTOR3('+(i*32+16.5)+',16,132.5),orientation=VECTOR3(0,0,0),resource=BOOLEAN(true),size=FLOAT('+(i<5?1:3)+'),amount=FLOAT(100)}')
}
const wave=`
local candidates=${encode(allowed)}
local land,water=0,0
local function place(id,b)
  local group=string.sub(id,3,3)
  local lx,lz=16+math.mod(land,15)*16,16+math.floor(land/15)*16
  local wx,wz=16+math.mod(water,15)*16,160+math.floor(water/15)*16
  local useLand=group~="s"
  if group=="b" then
    local dry=b:CanBuildStructureAt(id,{lx,16,lz})
    local wet=b:CanBuildStructureAt(id,{wx,12,wz})
    report("site",id,lx,lz,dry,wx,wz,wet)
    if not dry and not wet then
      for i=0,6 do
        local x=16.5+i*32
        if b:CanBuildStructureAt(id,{x-0.5,16,132}) then return x-0.5,132 end
        if b:CanBuildStructureAt(id,{x,16,132.5}) then
          return x,132.5
        end
      end
      return nil
    end
    useLand=dry
  end
  if useLand then land=land+1 return lx,lz end
  water=water+1
  return wx,wz
end
local function sample(k,u)
   report('status',GetGameTick(),k,u:GetUnitId(),u:GetCurrentLayer(),u:GetFractionComplete(),u:GetHealth(),u:GetMaxHealth(),u:GetBuildRate())
end
local function execute()
   local b=GetArmyBrain(1)
   local root=leader(1)
   report("start",root:GetUnitId(),GetTerrainHeight(16,16),GetTerrainHeight(16,160),GetSurfaceHeight(16,160))
   local queue={}
   local visited={}
   local actors={}
   local function register(key,u,depth)
      sample(key,u)
      table.insert(actors,{key,u})
      local choices=menu(u)
      for _,candidate in ipairs(choices) do
         if not visited[candidate] then
           visited[candidate]=true
           if candidates[candidate] then
             table.insert(queue,{candidate,key,depth+1})
           else report("unlisted",key,candidate) end
         end
      end
   end
   register(root:GetUnitId(),root,0)
   local n=1
   while n<=table.getn(queue) do
      local t=queue[n]
      local id=t[1]
      local x,z=place(id,b)
      if x then
         report('spawn',id,t[2],t[3],x,z)
         local u=CreateUnitHPR(id,1,x,GetSurfaceHeight(x,z),z,0,0,0)
         register(id,u,t[3])
      else report("skip",id,t[2],t[3]) end
      n=n+1
   end
   report('end',table.getn(actors))
   ForkThread(function()
     WaitTicks(5)
     local moves={}
     for _,p in ipairs(actors) do
       local id,u=p[1],p[2]
       if u:BeenDestroyed() then report("gone",GetGameTick(),id)
       else
         sample(id,u)
         menu(u)
         if u:TestCommandCaps("RULEUCC_Move") then
           local x,y,z=u:GetPositionXYZ()
           local order=IssueMove({u},{x+6,GetSurfaceHeight(x+6,z),z})
           report("move",GetGameTick(),id,order~=nil)
           if order then table.insert(moves,{u,id,x,z}) end
         end
       end
     end
     report('done',GetGameTick())
     WaitTicks(45)
     for _,p in ipairs(moves) do
       local u=p[1]
       if u:BeenDestroyed() then report("gone",GetGameTick(),p[2])
       else
         local x,y,z=u:GetPositionXYZ()
         local dx=x-p[3]
         local dz=z-p[4]
         report("result",GetGameTick(),p[2],dx*dx+dz*dz>0.25)
       end
     end
     report('final',GetGameTick())
   end)
end
function OnStart(self)
   menu(leader(1))
   ForkThread(function() WaitTicks(5) execute() end)
end`
for (let i = 1; i <= 4; i++) {
  emit('final'+i, wave, {seats:[i], options:{Victory:'sandbox'}, starts:[[8,8]], extras})
}

function action(name, factory, control, suffix, stop) {
  const starts = [[32,32],[224,32],[32,112],[224,112]]
  const keys = ['ue','ua','ur','xs']
  const script=`
local plan=${encode(keys.map((p,i)=>[...starts[i],p+"b0101",p+suffix]))}
local function launch()
 local stage={}
 for i,v in ipairs(plan) do
  local b=GetArmyBrain(i)
  local u=leader(i)
  local x=v[1]+6
  local z=v[2]
  local site={x,16,z}
  local target=v[4]
  if ${factory} then
    if u:CanBuild(v[3]) and b:CanBuildStructureAt(v[3],site) then
       u=CreateUnitHPR(v[3],i,x,16,z,0,0,0)
    end
  end
  local can=u:CanBuild(target)
  local valid=${factory} or b:CanBuildStructureAt(target,site)
  report("issue",GetGameTick(),i,u:GetUnitId(),target,can,valid)
  if can and valid and ${!control} then
    if ${factory} then IssueBuildFactory({u},target,1)
    else IssueBuildMobile({u},site,target,{},false) end
  end
  stage[i]={b,u,target}
 end
 local last=0
 for n=1,${stop+2} do
  local t=GetGameTick()
  if last~=t then
   for i,v in ipairs(stage) do
    local b=v[1]
    local count,other,frac,health=0,0,-1,-1
    for _,u in ipairs(b:GetListOfUnits(categories.ALLUNITS,false,false)) do
     if not u:BeenDestroyed() then
       if u:GetUnitId()==v[3] then
        count=count+1
        frac=u:GetFractionComplete()
        health=u:GetHealth()
       elseif u~=v[2] and u~=leader(i) then other=other+1 end
     end
    end
    report("flow",t,i,count,other,frac,health,b:GetEconomyUsage("MASS"),b:GetEconomyUsage("ENERGY"))
   end
   last=t
  end
  WaitTicks(1)
 end
end
function OnStart(self)
  ForkThread(function() WaitTicks(5) launch() end)
end`
  emit(name, script, {starts})
}

for (const [test, control, factory, suffix, stop] of [
  ['scout', 'scoutctrl', true, 'l0101', 90],
  ['wall', 'wallctrl', false, 'b5101', 90],
  ['factory1', 'factoryctrl', true, 'l0105', 165],
  ['mobile1', 'mobilectrl', false, 'b1101', 160],
]) {
  action(test, factory, false, suffix, stop)
  action(control, factory, true, suffix, stop)
}
