Nomad={}
local p=import('/lua/ui/panel.lua')
local rally=import('/lua/ui/game/rallypoint.lua')
local modes=import('/lua/ui/game/commandmode.lua')
local provider={}
local viewport=Prototype(moho.control_methods,moho.UIWorldView)
local ink='f5111e27'
local edge='ff526977'
local bright='ffedf6f4'
local muted='ff9db4bd'
local teal='ff5be4cd'
local amber='ffffc474'
local names={uel0001='Forge',uel0105='Courier',ueb0101='Ground plant',ueb0102='Hangar',
             ueb1101='Dynamo',ueb1103='Mass pump',ueb1105='Cell',ueb1106='Silo',
             uel0101='Kite',uel0106='Rook',uel0201='Anvil',uel0103='Cairn',
             kiln_lancer='Lancer',kiln_guard='Bastion',
             xnl0001='Nomads commander',xnl0105='Engineer',xnl0201='Assault tank',
             xnb0101='Land factory',xnb1101='Generator',xnb1103='Extractor',xnb2101='Turret',
             xnb1105='Energy store'}
local deck,actions,frame,width,height,scene
local sel,selectionKey,first
local status,caption,headline,health,detail,elapsed,counter,unitBar
local banks={}
local all={}
local modeText=''
local queueText,progress
local finished=false
local function clear(group)
    for _,c in ipairs(group) do c:Destroy() end
end
local function keep(c)
    table.insert(deck,c)
    return c
end
local function box(x,y,w,h,z,color)
    return keep(p.Fill(x,y,w,h,z,color))
end
local function text(x,y,size,color,value)
    return keep(p.Label(x,y,size,color,value))
end
local function button(x,y,w,h,title,action,color)
    local parts=p.Button(x,y,w,h,title,action,color)
    for _,c in ipairs(parts) do keep(c) end
    return parts[1]
end
local function world(name,x,y,w,h,mini)
    local v=viewport()
    v:__init(frame,name,mini and 8 or 1,mini,false)
    p.Place(v,x,y,w,h,mini and 8 or 1)
    v:EnableHitTest()
    keep(v)
    return v
end
function CreateWldUIProvider()
    InternalCreateWldUIProvider(provider)
end
function Hint(t)
    modeText=t
    if caption then caption:SetText(t) end
end

local function command(name,tip)
    return function()
        modes.StartCommandMode('order',{name='RULEUCC_'..name})
        Hint(tip)
    end
end
local function stop()
    modes.EndCommandMode(true)
    if sel then IssueUnitCommand(sel,'UNITCOMMAND_Stop',nil,true) end
end
local function plant(id)
    return id=='ueb0101' or id=='ueb0102' or id=='xnb0101'
end

local line,repeatLabel,pauseLabel
line={}
local page=1
local schedule={}
local marks={uel0105='courier',xnl0105='courier',uel0101='kite',uel0106='rook',uel0201='anvil',
             uel0103='cairn',kiln_lancer='ranger',xnl0201='ranger'}

local function amount(event)
    return (event and event.Modifiers and event.Modifiers.Shift or IsKeyDown('SHIFT')) and 5 or 1
end

local function remove(index,n)
    if schedule[index] then DecreaseBuildCountInQueue(index,math.min(n,schedule[index].count)) end
end

local function factory(id)
    return function(event)
        local n=amount(event)
        if event.Modifiers and event.Modifiers.Right then
            for i=table.getn(schedule),1,-1 do
                if schedule[i].id==id then remove(i,n) return end
            end
        else
            IssueBlueprintCommandToUnits(sel,'UNITCOMMAND_BuildFactory',id,n,false)
        end
    end
end

local function showQueue()
    clear(line)
    line={}
    if not first or not plant(first:GetUnitId()) or finished then return end
    deck=line
    local y=height-211
    local count=table.getn(schedule)
    local capacity=math.max(1,math.floor((width-324)/110))
    local pages=math.max(1,math.ceil(count/capacity))
    page=math.min(page,pages)
    box(189,y,width-189,52,10,ink)
    box(189,y,width-189,1,11,edge)
    if count==0 then
        text(202,y+16,15,muted,'Factory idle    /    Select a blueprint to begin production')
    end
    local start=(page-1)*capacity+1
    for i=start,math.min(count,start+capacity-1) do
        local entry=schedule[i]
        local x=201+(i-start)*110
        local function adjust(e)
            if e.Modifiers and e.Modifiers.Right then remove(i,amount(e))
            else IncreaseBuildCountInQueue(i,amount(e)) end
        end
        button(x,y+6,106,40,'',adjust,i==1 and 'ff18524e' or nil)
        keep(p.Image(x+6,y+15,22,22,20,'/textures/ui/common/game/strategicicons/kiln_'..
             (marks[entry.id] or 'works')..'_rest.dds'))
        text(x+33,y+9,13,bright,names[entry.id] or entry.id)
        text(x+33,y+25,12,teal,'x '..entry.count)
    end
    if pages>1 then
        if page>1 then button(width-117,y+8,33,36,'<',function() page=page-1 showQueue() end) end
        text(width-76,y+18,13,bright,page..'/'..pages)
        if page<pages then button(width-38,y+8,33,36,'>',function() page=page+1 showQueue() end) end
    end
    deck=all
end

function OnQueueChanged(entries)
    schedule=entries or {}
    showQueue()
end

local function factoryCommands()
    local y=height-38
    local function toggle()
        local value=not first:IsRepeatQueue()
        for _,u in ipairs(sel) do
            if plant(u:GetUnitId()) then u:ProcessInfo('SetRepeatQueue',value) end
        end
    end
    repeatLabel=button(201,y,106,30,'Repeat',toggle)
    pauseLabel=button(311,y,95,30,'Pause',function() SetPaused(sel,not GetIsPaused(sel)) end)
    if width>1020 then text(419,y+7,13,muted,'Right-click to remove    /    Shift for five') end
end
local function build(id)
    return function()
        modes.StartCommandMode('build',{name=id})
        Hint('Place '..names[id]..'    /    Shift to queue    /    Right-click to cancel')
    end
end
function StopOrders()
    if frame and not finished then stop() end
end

function PlaceStructure(kind)
    if not frame or finished then return end
    local chosen=GetSelectedUnits() or {}
    local id=chosen[1] and chosen[1]:GetUnitId()
    local guest=id=='xnl0001' or id=='xnl0105'
    if not guest and id~='uel0001' and id~='uel0105' then
        Hint('Select a builder first')
    elseif kind=='factory' and id=='uel0105' then
        Hint('Select your commander to place a plant')
    else
        local prefix=guest and 'xnb' or 'ueb'
        build(prefix..(kind=='factory' and '0101' or '1101'))()
    end
end
local function home()
    UISelectionByCategory('COMMAND',false,false,false,false)
    local chosen=GetSelectedUnits()
    if chosen and chosen[1] then
        GetCamera('WorldCamera'):MoveTo(chosen[1]:GetPosition(),nil,42,0.35)
    end
end

local function orders()
    for i,info in ipairs({
        {'Move   M',command('Move','Choose a destination')},
        {'Attack   A',command('Attack','Choose a target')},
        {'Patrol   P',command('Patrol','Choose a patrol point')},
        {'Reclaim   E',command('Reclaim','Choose wreckage')},
        {'Stop',stop}
    }) do
        local w=math.min(98,math.floor((width-469)/5)-4)
        button(201+(w+4)*(i-1),height-38,w,30,info[1],info[2])
    end
end

local function commanderPanel()
    local info=Nomad[first:GetEntityId()] or {tier=0}
    local y=height-197
    local slot=math.min(135,math.floor((width-210)/5))
    box(194,y-5,slot*5+8,40,12,ink)
    local function action(i,title,f,accent)
        button(201+slot*i,y,slot-4,30,title,f,accent)
    end
    action(0,'Overcharge',command('Overcharge','Choose a target within 22    /    Requires 7500 energy'),'ff245967')
    action(1,info.automatic and 'Auto on' or 'Auto off',function()
        SimCallback({Func='ToggleOvercharge',Args={}},true)
    end,info.automatic and 'ff236a5b' or nil)
    if info.upgrading then
        action(2,'Cancel refit',stop)
    elseif info.tier<2 then
        local heavy=info.tier==1
        action(2,heavy and 'Heavy rack' or 'Orbital link',function()
            IssueUnitCommand({first},'UNITCOMMAND_Script',{TaskName='EnhanceTask',
                Enhancement=heavy and 'OrbitalBombardmentHeavy' or 'OrbitalBombardment'},false)
            Hint(heavy and 'Heavy rack    /    3200 mass    150 000 energy' or
                'Refit queued    /    Stop cancels and loses invested resources')
        end,'ff49526a')
    else
        text(205+slot*2,y+7,15,teal,'Heavy online')
    end
    if info.tier==0 then
        text(204+slot*3,y+7,14,muted,info.upgrading and 'Linking frigate' or '1500 M    50 000 E')
    else
        local n=info.ammo or 0
        local reload=info.reload
        action(3,reload and 'Reload on' or 'Reload off',function()
            SimCallback({Func='OrbitalReload',Args={enabled=not reload}},true)
            Hint(reload and 'Reload off after this salvo' or info.tier==2 and
                'Heavy salvo    /    2000 mass    100 000 energy' or 'Salvo    /    250 mass    3600 energy')
        end,reload and 'ff236a5b' or nil)
        action(4,n>0 and 'Strike    1' or 'Strike    0',function()
            if n==0 then Hint('Enable reload and wait for the salvo to finish') return end
            command('Tactical','Designate a target within 200')()
        end,n>0 and 'ff8d4536' or nil)
    end
end

local function actionsFor(id)
    clear(actions)
    actions={}
    deck=actions
    page=1
    repeatLabel,pauseLabel=nil,nil
    if plant(id) then
        factoryCommands()
        OnQueueChanged(SetCurrentFactoryForQueueDisplay(first))
    else
        ClearCurrentFactoryForQueueDisplay()
        OnQueueChanged({})
        if id and string.sub(id,3,3)~='b' and id~='kiln_guard' then orders() end
    end
    caption.Top:Set(height-(plant(id) and 235 or id=='xnl0001' and 228 or 184))
    Hint('')
    deck=actions
    local y=height-122
    local x=201
    local function option(title,tip,action,icon)
        local w=math.min(98,math.floor((width-469)/(id=='ueb0101' and 6 or 5))-4)
        button(x,y,w,78,'',action)
        keep(p.Image(x+8,y+7,30,30,20,'/textures/ui/common/game/strategicicons/kiln_'..icon..'_rest.dds'))
        text(x+8,y+41,14,bright,title)
        text(x+8,y+59,11,muted,tip)
        x=x+w+4
    end
    if id=='xnl0001' or id=='xnl0105' then
        option('Generator','75 M   750 E',build('xnb1101'),'dynamo')
        option('Extractor','36 M   360 E',build('xnb1103'),'mill')
        option('Factory','240 M   2100 E',build('xnb0101'),'works')
        option('Turret','250 M   2000 E',build('xnb2101'),'tower')
        option('Storage','250 M   1200 E',build('xnb1105'),'cell')
        if id=='xnl0001' then commanderPanel() end
    elseif id=='xnb0101' then
        option('Engineer','52 M   260 E',factory('xnl0105'),'courier')
        option('Assault','54 M   270 E',factory('xnl0201'),'ranger')
        if x+244<width-250 then text(x+10,y+25,14,muted,'Shift adds five to the queue') end
    elseif id=='uel0001' or id=='uel0105' then
        option('Dynamo','75 M   750 E',build('ueb1101'),'dynamo')
        option('Mass pump','36 M   360 E',build('ueb1103'),'mill')
        if id=='uel0001' then
            option('Plant','240 M   2100 E',build('ueb0101'),'works')
            option('Hangar','210 M   2400 E',build('ueb0102'),'tower')
        end
        if scene.name=='Cinder Basin' or scene.name=='Caldera' then
            option('Bastion','120 M   900 E',build('kiln_guard'),'ranger')
        end
    elseif id=='ueb0101' or id=='ueb0102' then
        option('Courier','52 M   260 E',factory('uel0105'),'courier')
        if scene.name=='Cinder Basin' or scene.name=='Caldera' then
            option('Lancer','80 M   520 E',factory('kiln_lancer'),'ranger')
        end
        if id=='ueb0101' then
            option('Kite','12 M   80 E',factory('uel0101'),'kite')
            option('Rook','35 M   140 E',factory('uel0106'),'rook')
            option('Anvil','56 M   266 E',factory('uel0201'),'anvil')
            option('Cairn','36 M   180 E',factory('uel0103'),'cairn')
        end
        if x+244<width-250 then text(x+10,y+25,14,muted,'Shift adds five to the queue') end
    elseif id=='kiln_guard' or id=='xnb2101' then
        text(x,y+26,16,bright,'Defends nearby units automatically')
    elseif id and string.sub(id,3,3)=='b' then
        text(x,y+26,16,bright,'Connected to your resource grid')
    elseif id then
        text(x,y+26,16,bright,'Right-click to move or attack')
    else
        text(x,y+8,19,bright,'Select a unit')
        text(x,y+38,15,muted,'Drag to select a group. Right-click to give an order.')
    end
    deck=all
end

function OnSelectionChanged(old,new)
    selectionKey=nil
    rally.OnSelectionChanged(GetSelectedUnits())
end

local function refreshSelection()
    sel=GetSelectedUnits() or {}
    first=sel[1]
    if first and first:IsDead() then first=nil end
    local id=first and first:GetUnitId()
    local key=(first and first:GetEntityId() or '-')..'/'..table.getn(sel)
    local panel
    if id=='xnl0001' then
        panel=Nomad[first:GetEntityId()] or {tier=0}
        key=key..'/'..panel.tier..tostring(panel.upgrading)..tostring(panel.automatic)
            ..tostring(panel.loading)..tostring(panel.reload)..tostring(panel.ammo)
    end
    if key~=selectionKey then
        selectionKey=key
        actionsFor(id)
        headline:SetText(id and (names[id] or id) or 'No selection')
        detail:SetText(id and (table.getn(sel)..' selected') or 'Click a unit or drag a box')
    end
    if first then
        local hp,max=first:GetHealth(),first:GetMaxHealth()
        local q=first:GetCommandQueue()
        local work=first:GetWorkProgress()
        if plant(id) then
            local n=0
            for _,entry in ipairs(schedule) do n=n+entry.count end
            local focus=first:GetFocus()
            if focus then work=focus:GetFractionComplete() end
            queueText:SetText(n>0 and string.format('%s   /   %d queued',names[schedule[1].id] or 'Production',n) or 'Idle')
            progress.Width:Set(n>0 and math.max(0,math.min(182,182*work)) or 0)
            repeatLabel:SetText(first:IsRepeatQueue() and 'Repeat on' or 'Repeat off')
            pauseLabel:SetText(GetIsPaused(sel) and 'Resume' or 'Pause')
        elseif panel and (panel.upgrading or panel.loading) then
            local label=panel.upgrading and 'Refit' or 'Loading'
            queueText:SetText(string.format('%s   /   %d%%',label,math.floor(work*100)))
            progress.Width:Set(math.max(0,math.min(182,182*work)))
        elseif q and q[1] then
            local label=names[q[1].blueprintId] or 'Orders'
            queueText:SetText(string.format('%s   /   %d queued',label,table.getn(q)))
            progress.Width:Set(math.max(0,math.min(182,182*work)))
        else
            queueText:SetText('')
            progress.Width:Set(0)
        end
        health:SetText(string.format('%d / %d HP',hp,max))
        if panel then
            local e=GetEconomyTotals()
            local ready=e and e.stored and e.stored.ENERGY>=7500
            detail:SetText(first:IsOverchargePaused() and 'Overcharge cooling' or
                ready and 'Overcharge ready' or 'Overcharge needs 7500 E')
        end
        unitBar.Width:Set(math.max(1,math.floor(209*hp/math.max(1,max))))
    else
        health:SetText('')
        queueText:SetText('')
        progress.Width:Set(0)
        unitBar.Width:Set(0)
    end
end

local function resources(x,name,color)
    box(x,0,268,60,10,ink)
    text(x+13,8,13,color,name)
    local value=text(x+92,7,15,bright,'')
    local rate=text(x+207,7,14,color,'')
    box(x+12,33,244,10,13,'ff35454e')
    local meter=box(x+12,33,1,10,14,color)
    for i=1,9 do box(x+12+math.floor(24.4*i),33,1,10,15,ink) end
    banks[name]={value,rate,meter}
end

local function layout()
    clear(all)
    clear(actions or {})
    clear(line)
    line={}
    all,actions={},{}
    deck=all
    width,height=frame.Width(),frame.Height()
    selectionKey=nil
    world('WorldCamera',0,0,width,height,false)
    -- Keep the stock renderer's two-line status strip clear of orders.
    height=height-96
    box(0,height,width,96,6,ink)
    local y=height-159
    box(189,y,width-189,159,6,ink)
    box(0,y,width,1,9,edge)
    box(0,y-35,189,8,7,'ff16242c')
    box(0,y-35,189,1,9,edge)
    world('MiniMap',7,height-185,174,174,true)
    resources(0,'MASS','ff93e38f')
    resources(270,'ENERGY','ffffd468')
    box(width-265,0,265,60,10,ink)
    elapsed=text(width-250,8,18,bright,'')
    counter=text(width-250,35,13,muted,scene.name)
    button(width-91,9,78,32,'Leave',function() ExitGame() end)
    text(201,y+9,12,teal,'CONSTRUCTION     /     PRODUCTION')
    queueText=text(width-451,y+9,12,amber,'')
    progress=box(width-451,y+27,0,3,14,amber)
    box(width-251,y+10,1,135,9,edge)
    headline=text(width-231,y+12,22,bright,'')
    detail=text(width-231,y+44,14,muted,'')
    health=text(width-231,y+67,14,'ff9ae396','')
    box(width-231,y+90,209,6,12,'ff2d4250')
    unitBar=box(width-231,y+90,1,6,13,'ff88d78b')
    button(width-232,y+109,105,32,'Commander',home)
    button(width-121,y+109,100,32,'Select all',function()
        UISelectionByCategory('MOBILE',false,false,false,false)
    end)
    caption=text(206,y-25,15,bright,modeText)
    status=text(17,70,16,amber,'')
    if finished then finished=false Finish() end
end

function provider:CreateGameInterface()
    scene=SessionGetScenarioInfo()
    frame=GetFrame(0)
    layout()
    LOG('Field interface online',scene.name)
end
function provider:StopLoadingDialog() end

function OnBeat()
    if not frame then return end
    if frame.Width()~=width or frame.Height()-24~=height then layout() end
    local s=math.floor(GetGameTimeSeconds())
    elapsed:SetText(string.format('%02d:%02d',math.floor(s/60),s%60))
    local e=GetEconomyTotals()
    if e and e.stored then
        for kind,g in pairs(banks) do
            local n,limit=e.stored[kind],e.maxStorage[kind]
            g[1]:SetText(string.format('%d / %d',n,limit))
            g[2]:SetText(string.format('%+.0f',(e.income[kind]-e.lastUseActual[kind])*10))
            g[3].Width:Set(math.max(1,math.min(244,244*n/math.max(limit,1))))
        end
    end
    if Relay then
        counter:SetText(string.format('RELAY     %d   /   %d',Relay[1],Relay[2]))
    elseif Battle then
        counter:SetText(string.format('FORGES    %d   /   %d',Battle.left,Battle.right))
    end
    if not finished then refreshSelection() end
    if Battle and Battle.winner~=nil then Finish() end
end

function OnFocusArmyUnitDamaged(unit)
    if not finished and status and (unit:GetUnitId()=='uel0001' or unit:GetUnitId()=='xnl0001') then status:SetText('Commander under attack') end
end

function Finish()
    if finished or not frame then return end
    if Battle and Battle.winner==nil then return end
    finished=true
    rally.OnSelectionChanged({})
    ClearCurrentFactoryForQueueDisplay()
    clear(line)
    line={}
    status:SetText('')
    Hint('')
    clear(actions)
    actions={}
    modes.EndCommandMode(true)
    local winner=Battle and Battle.winner
    if Relay then winner=Relay[1]==Relay[2] and 0 or (Relay[1]>Relay[2] and 1 or 2) end
    local title='Match complete'
    if winner then
        local army=GetFocusArmy()
        if winner==0 then title='Draw'
        elseif army>0 then title=winner==((army-1)%2+1) and 'Victory' or 'Defeat'
        else title='Team '..winner..' wins' end
    end
    local x,y=math.floor(width/2)-155,math.floor(height/2)-85
    box(x,y,310,166,16,'fc0d1920')
    box(x,y,310,3,17,teal)
    text(x+28,y+16,32,bright,title)
    text(x+28,y+62,15,muted,import('/lua/ui/game/scoreaccum.lua').Summary())
    button(x+28,y+92,254,46,'Return to lobby',function() ExitGame() end,'ff216257')
end
