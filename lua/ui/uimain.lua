local p=import('/lua/ui/panel.lua')
local nomads=import('/lua/Variant.lua').Nomads
local home,away=1,nomads and 5 or 1
local map='cinder'
local modes={
    cinder={'Cinder Basin','1 vs 1    /    5 km','Destroy their commander. Protect yours.',
            'At 12 minutes the side with more total health wins.'},
    caldera={'Caldera','8 vs 8    /    81 km','Watch sixteen AI armies fight on eight fronts.',
              'You can also give orders to the first army.'},
    copper_relay={'Copper Relay','Training    /    5 km','Keep your courier closest to the center.',
                  'Earn a point each second for ten minutes.'}
}

function SetupUI()
    GetFrame(0)
end

local function launch(name,a,b)
    local players={}
    for i=1,(name=='caldera' and 16 or 2) do
        local faction=i==1 and a or b
        if name=='caldera' then faction=nomads and (i%4==2 or i%4==3) and 5 or 1 end
        players[i]={
            StartSpot=i, PlayerName=i==1 and 'Pilot' or 'AI '..i, Team=(i-1)%2+2, Faction=faction,
            Human=i==1, OwnerID='0', ArmyColor=i, PlayerColor=i, Civilian=false,
        }
    end
    LaunchSinglePlayerSession {
        scenarioInfo={
            file='/maps/'..name..'/'..name..'_scenario.lua',
            Options={RelayPractice=name=='copper_relay' and 'on' or nil,FogOfWar='none',Victory='sandbox'},
        },
        teamInfo=players,
    }
end
function BeginPractice() launch('copper_relay',1,1) end
function BeginBattle(first,second) launch('cinder',first or home,second or away) end
function BeginExhibition() launch('caldera',1,1) end

local room=import('/lua/ui/lobby/lobby.lua')
local network=false
local pilot='Pilot'
local address=''
local noticeText=''
local redraw=true
local white,teal,gold,muted='fff0f7f7','ff63efda','ffffc177','ff9db7c5'
local font='ffcadce2'
local red='ffff9885'

function SetNetwork(active)
    if room.State().phase=='starting' then return end
    if network==active then return end
    if room.State().phase~='idle' or room.State().error then room.Leave() end
    network=active
    noticeText=''
    redraw=true
end

local function factionName(n)
    return n==5 and 'Nomads' or 'Kiln'
end

function StartFrontEndUI()
    local f=GetFrame(0)
    local controls={}
    local w,h
    local function draw()
        for _,c in ipairs(controls) do
            c.closed=true
            c:Destroy()
        end
        controls={}
        local state=room.State()
        if state.phase~='idle' then network=true end
        w,h=f.Width(),f.Height()
        local scale=math.min(1.17,(w-30)/936,(h-52)/554)
        local function size(value) return math.floor(value*scale+.5) end
        local x=math.floor((w-size(936))/2)
        local y=math.floor((h-22-size(554))/2)
        local function add(c) table.insert(controls,c) return c end
        local function rect(a,b,r,t,color,z)
            return add(p.Fill(x+size(a),y+size(b),size(r),size(t),z or 8,color))
        end
        local function label(a,b,pt,color,str)
            return add(p.Label(x+size(a),y+size(b),size(pt),color,str))
        end
        local function button(a,b,r,t,str,fn,style)
            local color=style=='go' and 'ff166c65' or style=='on' and 'ff194b50' or 'ff203746'
            local objs=p.Button(x+size(a),y+size(b),size(r),size(t),str,fn,color)
            for _,c in ipairs(objs) do add(c) end
            if style then rect(a,b,3,t,teal,21) end
            return objs[1]
        end
        local function field(a,b,r,str,max,change,submit)
            rect(a,b,r,42,'ff081821',14)
            rect(a,b+41,r,1,'ff3e6270',15)
            return add(p.Input(x+size(a+10),y+size(b+8),size(r-20),size(28),str,max,change,submit))
        end
        local function team(a,b,selection,change,enabled)
            if nomads and enabled then
                button(a,b,102,36,'Kiln',function() change(1) end,selection==1 and 'on')
                button(a+106,b,102,36,'Nomads',function() change(5) end,selection==5 and 'on')
            else
                label(a,b+5,19,white,factionName(selection))
            end
        end

        local cover=math.max(w/1536,h/960)
        add(p.Fill(0,0,w,h,1,'ff07111c'))
        add(p.Image(math.floor((w-1536*cover)/2),math.floor((h-960*cover)/2),
            math.ceil(1536*cover),math.ceil(960*cover),2,'/textures/ui/relief.dds'))
        add(p.Fill(0,0,w,h,3,'4a031221'))
        rect(-2,0,940,554,'d508131e',5)
        rect(0,0,936,68,'f50f202c')
        rect(0,0,936,2,'ff3f6d75')
        for i=0,2 do
            for j=0,4 do
                rect(21+i*10+4-j,20+j*6,7,6,i==2 and gold or teal,9)
            end
        end
        label(70,14,30,white,'K I L N')
        label(204,27,13,muted,'FIELD COMMAND')
        button(503,15,136,40,'Skirmish',function() SetNetwork(false) end,not network and 'on')
        button(643,15,150,40,'Multiplayer',function() SetNetwork(true) end,network and 'on')
        button(839,15,76,40,'Quit',function() ExitApplication() end)
        rect(0,70,295,484,'e20c1b26')
        rect(296,70,1,484,'ff33505c')
        rect(297,70,639,484,'c8112733')
        local function mapHeader(which)
            local info=modes[which]
            rect(298,70,638,177,'ff152732')
            add(p.Image(x+size(298),y+size(70),size(638),size(177),9,'/textures/ui/relief.dds'))
            rect(298,70,638,177,'53021720',10)
            rect(298,83,264,78,'c0071721',11)
            rect(298,83,3,78,teal,12)
            label(324,94,13,teal,info[2])
            label(323,115,26,white,info[1])
            rect(298,195,638,52,'e1081621',11)
            label(324,210,16,white,info[3])
            for _,mark in ipairs({{657,teal},{848,gold}}) do
                local lanes=which=='caldera' and 8 or 1
                for i=1,lanes do
                    local mx,my=mark[1],130+14*(i-(lanes+1)/2)
                    local r=lanes==1 and 7 or 3
                    rect(mx-r-2,my-r-2,2*r+4,2*r+4,'ff0c1927',12)
                    rect(mx-r,my-r,2*r,2*r,mark[2],13)
                end
            end
        end
        if not network then
            label(22,96,13,teal,'BATTLEFIELD')
            for i,which in ipairs({'cinder','caldera','copper_relay'}) do
                local b=129+(i-1)*64
                button(20,b,255,55,modes[which][1],function() map=which redraw=true end,map==which and 'on')
                label(213,b+19,12,map==which and teal or muted,which=='caldera' and '8 v 8' or which=='cinder' and '1 v 1' or 'DRILL')
            end
            label(22,379,13,muted,'CONTROLS')
            for i,tip in ipairs({'Drag to select units','Right-click to give an order','Scroll for strategic zoom','Shift to queue orders'}) do
                label(22,389+26*i,15,font,tip)
            end
            mapHeader(map)
            if map=='cinder' then
                label(325,274,13,teal,'YOU     /     WEST')
                label(610,274,13,gold,'AI     /     EAST')
                team(325,299,home,function(n) home=n redraw=true end,true)
                team(610,299,away,function(n) away=n redraw=true end,true)
                label(325,377,16,white,'Commander elimination')
                label(325,404,15,muted,modes[map][4])
            else
                label(325,282,19,white,modes[map][4])
                if map=='caldera' then
                    label(325,332,16,muted,nomads and 'Four Kiln and four Nomads bases per side' or 'Eight Kiln bases per side')
                end
            end
            button(325,465,583,60,map=='caldera' and 'Start exhibition' or 'Launch match',function()
                if map=='cinder' then BeginBattle()
                elseif map=='caldera' then BeginExhibition() else BeginPractice() end
            end,'go')
            return
        end

        mapHeader('cinder')
        if state.phase=='idle' then
            label(21,96,13,teal,'YOUR CALLSIGN')
            field(20,125,255,pilot,18,function(value) pilot=value end)
            label(21,198,13,muted,'FACTION')
            team(20,225,home,function(n) home=n redraw=true end,true)
            label(21,356,17,white,'Create a match')
            label(21,388,14,muted,'Invite one other player with')
            label(21,411,14,muted,'the same game version.')
            button(20,465,255,60,'Host match',function() room.Host(pilot,home) end,'go')
            local function join() room.Join(pilot,home,address) end
            label(325,270,21,white,'Join a match')
            label(325,310,14,muted,'Paste an invitation code or enter the host IP and port')
            field(325,342,583,address,96,function(value) address=value end,join)
            label(325,401,14,state.error and red or muted,
                state.error and string.sub(state.error,1,72) or 'For example, 192.168.1.20:16010')
            button(325,465,583,60,'Join match',join,'go')
            return
        end

        local host=state.host
        local mine=host and 1 or 2
        local starting=state.phase=='starting'
        if host then
            label(21,96,13,teal,'HOST    /    DIRECT CONNECT')
            label(21,136,20,white,'UDP port  '..tostring(state.port or '...'))
            label(21,179,14,muted,'On a local network, share your')
            label(21,202,14,muted,'IP address and this port.')
            if state.code then
                label(21,261,13,teal,'INTERNET INVITATION')
                label(21,291,13,font,string.sub(state.code,1,26))
                label(21,311,13,font,string.sub(state.code,27))
                button(20,354,255,41,'Copy invitation code',function()
                    noticeText=CopyToClipboard(state.code) and 'Copied to clipboard' or 'Copy failed'
                    redraw=true
                end)
                label(21,405,14,muted,noticeText)
            end
        else
            label(21,96,13,teal,'GUEST    /    DIRECT CONNECT')
            label(21,136,20,white,state.phase=='connecting' and 'Connecting...' or 'Connected')
            label(21,187,14,muted,'The host can start when')
            label(21,210,14,muted,'you mark yourself ready.')
            if nomads then
                label(21,252,14,muted,'A change of faction clears')
                label(21,275,14,muted,'your ready status.')
            end
        end
        if not starting then
            button(20,465,255,60,host and 'Close match' or 'Leave match',function()
                room.Leave()
                noticeText=''
            end)
        end
        for i=1,2 do
            local a=325+(i-1)*285
            local seat=state.seats[i]
            local side=i==1 and 'WEST' or 'EAST'
            label(a,274,13,i==1 and teal or gold,side..(i==mine and '    /    YOU' or ''))
            label(a,302,18,white,seat and seat.nick or 'Waiting for player...')
            if seat then
                team(a,342,seat.choice,room.Pick,i==mine and not starting and (host or not state.ready))
            end
        end
        local tip=state.ready and 'Guest ready' or 'Waiting for guest confirmation'
        if state.phase=='waiting' then tip='Waiting for an opponent to join'
        elseif state.phase=='connecting' then tip='Establishing connection'
        elseif starting then tip='Loading battlefield' end
        label(325,407,15,state.error and red or state.ready and teal or muted,state.error or tip)
        if state.phase=='paired' and not host then
            button(325,465,583,60,state.ready and 'Cancel ready' or 'Ready',function()
                room.SetReady(not state.ready)
            end,state.ready and 'on' or 'go')
        elseif state.phase=='paired' and state.ready then
            button(325,465,583,60,'Start match',room.Start,'go')
        else
            rect(325,465,583,60,'ff192e39')
            label(338,485,15,muted,starting and 'Starting match...' or 'Waiting...')
        end
    end
    room.Observe(function() redraw=true end)
    draw()
    ForkThread(function()
        while true do
            WaitSeconds(.05)
            if redraw or f.Width()~=w or f.Height()~=h then
                redraw=false
                draw()
            end
        end
    end)
end

function NoteGameOver()
    import('/lua/ui/game/gamemain.lua').Finish()
end

local errorBeat, status
local function notice(message)
    if not status and message~='' then
        status = p.Label(32,14,17,'ffffab80',message)
    end
    if status then status:SetText(message) end
end

function UpdateDisconnectDialog()
    if errorBeat then return end
    local message = ''
    for _,client in ipairs(GetSessionClients()) do
        if not client['local'] then
            if not client.connected then
                message = client.name..' disconnected'
            elseif client.quiet>=5000 then
                message = 'Waiting for '..client.name
            end
        end
    end
    notice(message)
end

function ShowDesyncDialog(beat, details)
    errorBeat = errorBeat or beat
    notice('Simulation mismatch at tick '..tostring(errorBeat))
    WARN('Simulation mismatch at tick '..tostring(beat))
end
