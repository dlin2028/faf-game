-- The camera and capture calls live in the replay's UI VM.
local camera=GetCamera('WorldCamera')
local game=import('/lua/ui/game/gamemain.lua')
-- Disk writes finish asynchronously after the last simulation tick.
local capture=import('/lua/ui/game/screenshot.lua')
local original=capture.Saved
local requested,saved=0,0
capture.Saved=function(name)
    saved=saved+1
    return original(name)
end
local function record(directory)
    requested=requested+1
    ConExecute('Dump_Frame "'..folder..'/'..directory..'"')
end
local function view(x,z,zoom,heading,pitch,seconds)
    camera:MoveTo({x,10,z},{heading or math.pi,pitch or 1.10},zoom,seconds or 0)
end
local function square(x) return x*x end
local function column(army)
    local best,progress
    for id=0,400 do
        local u=GetUnitById(id)
        if u and not u:IsDead() and u:GetArmy()==army and u:GetUnitId()=='kiln_lancer' then
            local p=u:GetPosition()
            if not progress or p[1]>progress then best,progress=u,p[1] end
        end
    end
    return best
end

-- Pick a point where a moving column is closest to its opponent's base.
local function pressure(tick,lane,east)
    local x,z=east and 2846 or 1250,256+512*lane
    local best,d=x,math.huge
    local side=east and 1 or 0
    for id=0,math.min(16000,800+tick*2) do
        local u=GetUnitById(id)
        if u and not u:IsDead() and u:GetArmy()%2==side then
            local bp=u:GetUnitId()
            if bp=='kiln_lancer' or bp=='xnl0201' then
                local p=u:GetPosition()
                local dist=square(p[1]-x)+square(p[3]-z)
                if dist<d and math.abs(p[3]-z)<44 then best,d=p[1],dist end
            end
        end
    end
    if d<square(125) then
        view((x+best)/2,z,math.max(42,math.sqrt(d)*.81),east and 2.81 or 3.45,.96)
    else
        view(x,z,42,east and 3.59 or 2.69,.9)
    end
    LOG('CAMERA lane='..lane..' base='..x..' nearest='..best)
end

ForkThread(function()
    local nextFrame=GameTick()
    local shot=-1
    local leader
    while true do
        local t=GameTick()
        local segment= t<640 and 0 or t<990 and 1 or t<1450 and 2 or t<1820 and 3 or
                       t<2240 and 4 or t<6780 and 5+math.floor((t-2240)/380) or 18
        if shot~=segment then
            shot=segment
            if shot==0 then view(1249,256,36,3.55,.83)
            elseif shot==1 then view(2847,256,38,2.76,.85)
            elseif shot==2 then leader=column(1)
            elseif shot==3 then view(2275,256,68,3.14,1.15)
            elseif shot==4 then view(2048,2048,5500,3.14,1.48)
            elseif shot==18 then view(2840,256,94,3.14,1.14)
            else
                local lane=(shot-5)%8
                pressure(t,lane,(shot%4)==1 or (shot%4)==0)
            end
        end
        if shot==2 and leader and not leader:IsDead() then
            local p=leader:GetPosition()
            view(p[1]+6,p[3],49,3.1,1.05,.09)
        end
        if game.Battle and game.Battle.winner~=nil then
            LOG('EXHIBITION result tick='..t..' winner='..game.Battle.winner)
            for i=1,8 do WaitSeconds(0) end
            record('result')
            local deadline=GetSystemTimeSeconds()+6
            while saved<requested and GetSystemTimeSeconds()<deadline do WaitSeconds(0) end
            LOG('EXHIBITION saved='..saved..' requested='..requested)
            ExitApplication()
            return
        end
        if t>=nextFrame then
            local cfg=camera:SaveSettings()
            LOG(string.format('EXHIBITION shot=%d tick=%d x=%.2f z=%.2f zoom=%.2f',shot,t,cfg.Focus[1],cfg.Focus[3],cfg.Zoom))
            record('frames/'..string.format('%04d',t))
            nextFrame=math.max(nextFrame+9,t+1)
        end
        WaitSeconds(0)
    end
end)
