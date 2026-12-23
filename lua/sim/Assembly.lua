-- Shared physical tools. A lift rises through the foundation, while
-- the torch scans successive layers at the current unfinished height.
Tool = Prototype(moho.entity_methods,moho.projectile_methods)
function Tool:OnCreate()
    self:SetMaxHealth(1)
    self:SetHealth(nil,1)
end

function Tool:OnImpact()
    self:Destroy()
end

function Start(target,builder)
    local tools = {}
    local function attach(kind,x,y,z,anchor)
        local tool = (anchor or target):CreateProjectile('/signals/'..kind..'_proj.bp',x,y,z)
        -- The base plate expires on its own. The lift's plates leave
        -- with the lift, including for sub-minute construction jobs.
        if kind~='plate' or anchor then table.insert(tools,tool) end
        return tool
    end
    local where = target:GetPosition()
    local from = builder:GetPosition()
    local dx,dz = from[1]-where[1],from[3]-where[3]
    local hx,hz,height=0.5,0.5,0.75
    local id=target:GetUnitId()
    if id=='ueb0101' then hx,hz,height=2.5,2.725,4.5
    elseif id=='ueb0102' then hx,hz,height=2.75,2.75,4.5
    elseif id=='ueb1103' then hx,hz,height=0.625,0.625,1.25 end
    local sx,sz,alongX,alongZ = 0,0,0,0
    if math.abs(dx)>math.abs(dz) or (dx>0 and dx==math.abs(dz)) then
        sx,alongZ = dx < 0 and -hx or hx, 2*hz
    else
        sz,alongX = dz < 0 and -hz or hz, 2*hx
    end
    -- A pair starts at the corners with the nearer tool first.
    -- A worker starts at the centre then scans from the nearer end.
    local paired=builder:GetUnitId()=='uel0001'
    local side=alongX~=0 and 1 or 3
    local origin=where[side]
    local span=(alongX+alongZ)/2
    local lo,hi=math.abs(origin-span-from[side]),math.abs(origin+span-from[side])
    if (paired and lo<hi) or (not paired and hi<lo) then
        alongX,alongZ=-alongX,-alongZ
    end
    local start = GetGameTick()
    -- Fit the exhaust port when the site is placed. This must precede
    -- the scheduled fire and debris updates that also consume random draws.
    local assist=target.exhaustPort~=nil
    if not assist then
        local bank = Random(1,1)
        target.exhaustPort = (bank-1)*4 + Random(1,4)
    end
    -- The construction stage creates the site and worker attachment.
    -- Tools are allocated in scheduler order alongside other active sites.
    ForkThread(function()
        if target:BeenDestroyed() or builder.project ~= target then return end
        if not assist then attach('plate',0,0,0) end
        local twin
        if paired then
            twin=attach('torch',sx+alongX*0.5,0,sz+alongZ*0.5)
        end
        local offset=twin and -0.5 or 0
        local torch = attach('torch',sx+alongX*offset,0,sz+alongZ*offset)
        torch.nozzle = target.exhaustPort
        local lift, lastLevel, direction = nil, height, 1
        while not target:BeenDestroyed() and builder.project == target do
            local age = GetGameTick()-start
            local level = height * (1-target:GetFractionComplete())
            if age == 1 and not assist then
                lift = attach('lift',0,-height,0)
                lift:SetVelocity(0,height*1.4,0)
            elseif age == 8 and lift then
                lift:SetVelocity(0,0,0)
            end
            local sweep=age-(assist and 0 or 7)
            if sweep>=0 and sweep%5==0 then
                Warp(torch,{where[1]+sx-direction*alongX*0.5, where[2]+level,
                            where[3]+sz-direction*alongZ*0.5})
                torch:SetVelocity(2*direction*alongX,0,2*direction*alongZ)
                if twin then
                    Warp(twin,{where[1]+sx+direction*alongX*0.5,where[2]+level,
                               where[3]+sz+direction*alongZ*0.5})
                    twin:SetVelocity(-2*direction*alongX,0,-2*direction*alongZ)
                end
                direction = -direction
            end
            if age>=10 and (age-10)%11 == 0 and lift and level~=lastLevel then
                attach('plate',0,level,0,lift)
                lastLevel = level
            end
            coroutine.yield(1)
        end
    end)
    return tools
end
