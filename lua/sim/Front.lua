-- A team wins by destroying all opposing command vehicles. If both
-- teams still have commanders when the clock runs out, count commanders
-- first and remaining army health second.
local exhibition=ScenarioInfo.size[1]==4096
local available=import('/lua/Variant.lua').Nomads
local nomads={uel0001='xnl0001',uel0105='xnl0105',kiln_lancer='xnl0201',ueb1101='xnb1101',ueb1103='xnb1103',ueb0101='xnb0101',kiln_guard='xnb2101'}
local leaders={}
local bases={}
local function side(i) return (i-1)%2+1 end
local function live(u)
    return u and not u:BeenDestroyed() and u:GetHealth()>0
end

function Prepare()
    for i,brain in ipairs(ArmyBrains) do
        local start=Scenario.MasterChain._MASTERCHAIN_.Markers[brain.Name].position
        local x,z=start[1],start[3]
        local dir=i%2==1 and 1 or -1
        -- Each team fields four bases from each available roster.
        local selected=available and ((exhibition and (i%4==2 or i%4==3)) or
            (not exhibition and brain:GetFactionIndex()==5))
        local function choose(id) return selected and nomads[id] or id end
        local function add(id,a,b)
            local px,pz=x+dir*a,z+b
            return CreateUnitHPR(choose(id),i,px,GetSurfaceHeight(px,pz),pz,0,0,0)
        end
        SetArmyStart(i,x,z)
        bases[i]={x=x,z=z,dir=dir,choose=choose}
        for j in ipairs(ArmyBrains) do
            if i~=j then SetAlliance(i,j,side(i)==side(j) and 'Ally' or 'Enemy') end
        end
        leaders[i]=add('uel0001',0,0)
        bases[i].factory=add('ueb0101',-5.5,0.5)
        add('ueb1101',-1.5,-4.5)
        add('ueb1101',-1.5,4.5)
        for j=1,4 do
            local dz=j<3 and -6.5 or 6.5
            local dx=j%2==1 and -5.5 or -8.5
            CreateResourceDeposit('Mass',x+dir*dx,10,z+dz,1)
            add('ueb1103',dx,dz)
        end
        for _,dz in ipairs({-8.5,8.5}) do CreateResourceDeposit('Mass',x+dir*7.5,10,z+dz,1) end
        add('uel0105',1,-2)
        for j=-2,2 do add('kiln_lancer',5+math.abs(j),2*j) end
        local b=bases[i]
        b.seen={}
        b.made=0
        b.defenses=0
        local roster={}
        for _,v in ipairs(brain:GetListOfUnits(categories.ALLUNITS,false)) do
            b.seen[v:GetEntityId()]=true
            table.insert(roster,v:GetUnitId())
        end
        table.sort(roster)
        LOG('FRONT roster='..(selected and 'nomads' or 'kiln')..' army='..i..' deployed='..table.concat(roster,','))
        LOG(string.format('FRONT army=%d team=%d x=%d z=%d ai=%s',i,side(i),x,z,tostring(exhibition or brain.computer==true)))
    end
end

local function enemy(i)
    local best,dist
    local b=bases[i]
    for j,u in ipairs(leaders) do
        if side(i)~=side(j) and live(u) then
            local p=u:GetPosition()
            local dx,dz=p[1]-b.x,p[3]-b.z
            local d=dx*dx+dz*dz
            if not dist or d<dist then best,dist=u,d end
        end
    end
    return best
end

local function command(i,brain)
    local b=bases[i]
    local commander=leaders[i]
    local committed={}
    coroutine.yield(12)
    if live(commander) then
        IssueBuildMobile({commander},{b.x+5*b.dir,10,b.z+6},b.choose('kiln_guard'),{})
        IssueBuildMobile({commander},{b.x+5*b.dir,10,b.z-6},b.choose('kiln_guard'),{})
    end
    for _,u in ipairs(brain:GetListOfUnits(categories.ENGINEER,false)) do
        if u:GetUnitId()==b.choose('uel0105') then
            IssueBuildMobile({u},{b.x+7.5*b.dir,10,b.z-8.5},b.choose('ueb1103'),{})
            IssueBuildMobile({u},{b.x+7.5*b.dir,10,b.z+8.5},b.choose('ueb1103'),{})
        end
    end
    local old
    while live(commander) do
        local target=enemy(i)
        if not target then return end
        if live(b.factory) and not b.factory:GetUnitBeingBuilt() then
            IssueBuildFactory({b.factory},b.choose('kiln_lancer'),3)
        end
        local troops={}
        for _,u in ipairs(brain:GetListOfUnits(categories.RAIDER,false)) do
            if u:GetFractionComplete()==1 and not u:IsUnitState('Attached') then
                if not committed[u] or target~=old or table.getn(u:GetCommandQueue())==0 then
                    table.insert(troops,u)
                    committed[u]=true
                end
            end
        end
        if troops[1] then
            IssueClearCommands(troops)
            IssueAggressiveMove(troops,target:GetPosition())
            IssueAttack(troops,target)
        end
        old=target
        coroutine.yield(81+Random(0,25))
    end
end

local function result(t)
    local count={0,0}
    local hp={0,0}
    local total=0
    local scores={}
    for i,u in ipairs(leaders) do
        local team=side(i)
        if live(u) then count[team]=count[team]+1 end
        local b=bases[i]
        local before,initial=hp[team],total
        for _,v in ipairs(ArmyBrains[i]:GetListOfUnits(categories.ALLUNITS,false)) do
            -- Non-targetable support craft cannot decide a tie on the ground.
            if live(v) and v:GetUnitId()~='xno0001' then
                hp[team]=hp[team]+math.floor(v:GetHealth())
                total=total+1
                if v:GetFractionComplete()==1 and not b.seen[v:GetEntityId()] then
                    b.seen[v:GetEntityId()]=true
                    if v:GetUnitId()==b.choose('kiln_lancer') then b.made=b.made+1 end
                    if v:GetUnitId()==b.choose('kiln_guard') then b.defenses=b.defenses+1 end
                end
            end
        end
        scores[i]={general={score=hp[team]-before,currentunits=total-initial},team=team}
    end
    local winner
    if count[1]==0 or count[2]==0 or t>=7200 then
        if count[1]~=count[2] then winner=count[1]>count[2] and 1 or 2
        elseif hp[1]~=hp[2] then winner=hp[1]>hp[2] and 1 or 2
        else winner=0 end
    end
    Sync.Battle={left=count[1],right=count[2],winner=winner}
    if winner or t==10 or t%300==0 then Sync.Scores={tick=t,armies=scores} end
    if t%100==0 or winner then
        LOG(string.format('FRONT tick=%d leaders=%d,%d hp=%d,%d units=%d winner=%s',
             t,count[1],count[2],hp[1],hp[2],total,tostring(winner)))
    end
    if winner then
        for i in ipairs(leaders) do
            local b=bases[i]
            LOG(string.format('FRONT built army=%d raiders=%d defenses=%d',i,b.made,b.defenses))
            if winner>0 and side(i)~=winner then SetArmyOutOfGame(i) end
        end
        EndGame()
        return true
    end
end
function Start()
    for i,b in ipairs(ArmyBrains) do
        if exhibition or b.computer then ForkThread(command,i,b) end
    end
    ForkThread(function()
        while GetGameTick()<10 do coroutine.yield(1) end
        while true do
            if result(GetGameTick()) then return end
            coroutine.yield(11)
        end
    end)
end
