// Independent measurement overlay for the screened T605 group 7 laboratory script.
// T609 instrumentation. This module does not launch or read any provider.
const watcher=probe=>`
local function living(u)
    return u and not u:BeenDestroyed()
end
local function link(owner,u,role,index)
    if not living(u) then
        mark('link',entity(owner),role,index,u and 'disposed' or 'absent')
        return
    end
    local id=entity(u)
    local commands=u:GetCommandQueue()
    mark('link',entity(owner),role,index,'live',id,u:GetUnitId(),u:GetArmy(),u:GetCurrentLayer(),
        entity(u:GetParent()),u:IsUnitState('Attached'),entity(u.Parent),entity(u.SpawnedBy),entity(u:GetFocusUnit()),
        entity(u:GetGuardedUnit()),u:IsPaused(),table.getn(commands),commands[1] and commands[1].commandType or -1)
${probe?`    observe(u,{0,1})
    if role=='bot' then
        local x,y,z=u:GetPositionXYZ('Muzzle_01')
        local i,j,k=u:GetBoneDirection('Muzzle_01')
        mark('named',id,'Muzzle_01',x,y,z,i,j,k)
    end`:''}
end
local function helpers(lanes,all)
    local sc=lanes[2].u
    local pod=nil
    local n=0
    for _,u in ipairs(all) do
        if living(u) and u:GetUnitId()=='uea0003' then
            pod=u
            n=n+1
        end
    end
    local c=lanes[3].u
    mark('helpers',n,entity(sc),entity(c),c.BuildBotTotal or -1,c.BuildBotsNext or -1,
        c.BotBone or -1,c.ReturnBotsThreadInstance and true or false)
    link(sc,pod,'pod',1)
    if living(pod) then link(pod,pod.guardDummy,'anchor',1) end
    for i=1,c.BuildBotTotal or 0 do
        link(c,c.BuildBots and c.BuildBots[i],'bot',i)
    end
end
`
export function observeHelpers(script,probe){
 const declaration='local function run()'
 const sample='        for i,l in ipairs(lanes) do sample(i,l,all) end'
 if(typeof probe!=='boolean'||script.split(declaration).length!==2||script.split(sample).length!==2)throw new Error('Expected a T605 group 7 script')
 return script.replace(declaration,watcher(probe)+declaration).replace(sample,sample+'\n        helpers(lanes,all)')
}
