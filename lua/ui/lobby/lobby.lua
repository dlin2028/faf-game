-- A two-seat direct-connect lobby. The host owns the roster. Both clients
-- construct the launch configuration from the last accepted roster.
local hasNomads=import('/lua/Variant.lua').Nomads
local Link=Prototype(moho.lobby_methods)
local link
local state={phase='idle'}
local notify

local function changed()
    if notify then notify() end
end

function Observe(fn) notify=fn end
function State() return state end

local function faction(id)
    return id==1 or (hasNomads and id==5)
end

local function name(text)
    if type(text)~='string' then return nil end
    local clean=string.gsub(text,'^%s*(.-)%s*$','%1')
    if string.len(clean)<1 or string.len(clean)>18 or string.find(clean,'[%c<>]') then return nil end
    return clean
end

local function seat(id,nick,choice)
    return {id=tostring(id),nick=nick,choice=choice}
end

function Leave(message)
    local old=link
    link=nil
    state={phase='idle',error=message}
    if old then old:Destroy() end
    changed()
end

local function failed(msg)
    Leave(tostring(msg))
    return false
end

local function connect(nick,choice,host,address)
    if link then return false end
    nick=name(nick)
    if not nick then return failed('Enter a player name, up to 18 characters.') end
    if not faction(choice) then return failed('Choose an installed faction.') end
    if not host then
        address=string.gsub(address or '','%s','')
        if address=='' then return failed('Enter an address or invitation code.') end
        if not string.find(address,':') and string.len(address)~=52 then address=address..':16010' end
        address=ValidateIPAddress(address)
        if not address then return failed('Check the address and port or paste the full code.') end
    end
    state={phase='connecting',host=host,nick=nick,choice=choice,seats={},version=0,ready=false}
    link=InternalCreateLobby(Link,'UDP',0,2,nick)
    if not link then return failed('Could not open a network port.') end
    if host then link:HostGame() else link:JoinGame(address) end
    changed()
    return true
end

function Host(nick,choice) return connect(nick,choice,true) end
function Join(nick,choice,address) return connect(nick,choice,false,address) end

function Link:Hosting()
    if self~=link then return end
    state.seats[1]=seat(self:GetLocalPlayerID(),state.nick,state.choice)
    state.port=self:GetLocalPort()
    state.phase='waiting'
    LOG('ROOM open port='..tostring(state.port))
    changed()
end

-- RTS Core posts the host's internet join code through this callback.
function AddChatText(text)
    if not link or not state.host then return end
    local code=string.match(text,'([a-zA-Z2-7]+)$')
    if code and string.len(code)==52 then state.code=code changed() end
end

function Link:ConnectionToHostEstablished(id,nick,host)
    if self~=link then return end
    state.peer=tostring(host)
    self:SendData(state.peer,{action='takeSeat',choice=state.choice})
end

local function publish(reset)
    state.error=nil
    if reset then
        state.ready=false
        state.version=state.version+1
    end
    if state.peer then
        link:SendData(state.peer,{action='seats',first=state.seats[1],second=state.seats[2],
            version=state.version,ready=state.ready})
    end
    changed()
end

local function launch()
    local players={}
    for i,s in ipairs(state.seats) do
        players[i]={OwnerID=s.id,PlayerName=s.nick,Faction=s.choice,Team=i+1,StartSpot=i,
                    ArmyColor=i,PlayerColor=i,Human=true,AIPersonality='',Civilian=false,Ready=true}
    end
    state.phase='starting'
    changed()
    link:LaunchGame{
        PlayerOptions=players,GameMods={},Observers={},
        GameOptions={ScenarioFile='/maps/cinder/cinder_scenario.lua',FogOfWar='explored',
                     Victory='sandbox',GameSpeed='normal',NoRushOption='Off',CheatsEnabled='false'},
    }
end

function Link:DataReceived(msg)
    if self~=link or state.phase=='starting' then return end
    local who=tostring(msg.SenderID)
    if state.host then
        if msg.action=='takeSeat' then
            if state.peer and state.peer~=who then self:EjectPeer(who,'Game full') return end
            local guest=name(msg.SenderName)
            if not guest or not faction(msg.choice) then self:EjectPeer(who,'Invalid player') return end
            if guest==state.nick then guest=string.sub(guest,1,15)..' II' end
            state.peer=who
            state.seats[2]=seat(who,guest,msg.choice)
            state.phase='paired'
            publish(true)
        elseif who==state.peer and msg.version==state.version then
            if msg.action=='ready' and type(msg.on)=='boolean' then
                state.ready=msg.on
                publish(false)
            elseif msg.action=='pick' and faction(msg.choice) then
                state.seats[2].choice=msg.choice
                publish(true)
            end
        end
    elseif who==state.peer then
        if msg.action=='seats' then
            local a,b=msg.first,msg.second
            if type(a)~='table' or type(b)~='table' or a.id~=who or b.id~=tostring(self:GetLocalPlayerID())
                or not name(a.nick) or not name(b.nick) or not faction(a.choice) or not faction(b.choice)
                or type(msg.version)~='number' or msg.version<state.version or type(msg.ready)~='boolean' then return end
            state.seats={a,b}
            state.version=msg.version
            state.ready=msg.ready
            state.phase='paired'
            changed()
        elseif msg.action=='start' and state.phase=='paired' and state.ready and state.version==msg.version then
            launch()
        end
    end
end

function Pick(choice)
    if not link or not faction(choice) or not (state.phase=='paired' or state.phase=='waiting') then return end
    local mine=state.seats[state.host and 1 or 2]
    if mine.choice==choice then return end
    if state.host then
        mine.choice=choice
        publish(true)
    elseif not state.ready then
        link:SendData(state.peer,{action='pick',choice=choice,version=state.version})
    end
end

function SetReady(on)
    if link and state.phase=='paired' and not state.host then
        link:SendData(state.peer,{action='ready',on=on,version=state.version})
    end
end

function Start()
    if not link or not state.host or state.phase~='paired' or not state.ready then return false end
    local peers=link:GetPeers()
    if table.getn(peers)~=1 or tostring(peers[1].id)~=state.peer or peers[1].status~='Established' then
        state.error='Waiting for a single connected opponent.'
        changed()
        return false
    end
    link:SendData(state.peer,{action='start',version=state.version})
    launch()
    return true
end

function Link:PeerDisconnected(nick,id)
    if self~=link or tostring(id)~=state.peer then return end
    if not state.host then Leave('Host disconnected.') return end
    state.peer=nil
    state.seats[2]=nil
    state.phase='waiting'
    publish(true)
end
function Link:Ejected(reason)
    if link==self then Leave('Host closed your seat. '..tostring(reason)) end
end
function Link:ConnectionFailed(reason)
    if link==self then Leave('Could not join. '..tostring(reason)) end
end
function Link:GameLaunched()
    LOG('ROOM launched seat='..(state.host and '1' or '2')..' version='..state.version)
end
