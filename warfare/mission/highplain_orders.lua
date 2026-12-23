local industry = import("/maps/highplain/highplain_industry.lua")
local session

function Bind(world)
    session = world
end

local function apply(world, army, u, args)
    local op, role = args.op, args.option
    local target = world.byId[args.target]
    if op == 3 and u.role <= 11 then
        if args.target ~= -1 and (not target or target.team == u.team or target.seen ~= 1) then return false end
        u.target = target and target.id or nil
        world.move(u,args.x,args.z)
    elseif op == 4 then
        if u.role > 2 then return false end
        for _, builder in ipairs(army.units) do
            for _, job in ipairs(builder.queue) do
                if job.x then
                    local dx, dz = job.x-args.x, job.z-args.z
                    if dx*dx + dz*dz < 81 then return false end
                end
            end
        end
        return industry.Build(world,u,role,args.x,args.z)
    elseif op == 5 then
        if u.role == 1 and (role == 17 or role == 18) then
            return industry.Promote(army,role-15)
        end
        return industry.Train(world,u,role)
    elseif op == 6 and (u.role == 12 or u.role == 13) then
        u.rallyX, u.rallyZ = args.x, args.z
    elseif op == 8 and u.role <= 11 and target and target.team == u.team and target ~= u then
        IssueClearCommands({u.unit})
        IssueGuard({u.unit},target.unit)
    else
        return false
    end
    return true
end

local function integer(n)
    return type(n) == "number" and n == math.floor(n)
end

function DoCallback(name,args,selectedUnits)
    if name ~= "HighPlainOrder" or not session or session.winner or type(args) ~= "table" then return end
    local source = GetCurrentCommandSource()
    if source ~= 1 and source ~= 2 then return end
    local army = session.armies[source]
    if not army.alive or not integer(args.op) or not integer(args.option) or not integer(args.target) then return end
    if type(args.x) ~= "number" or type(args.z) ~= "number" then return end
    if not (args.x >= 0 and args.x <= 2048 and args.z >= 0 and args.z <= 2048) then return end
    local selected, ids = {}, {}
    for i, native in ipairs(selectedUnits or {}) do
        if i > 128 or native:GetArmy() ~= source then return end
        local u = session.byId[tonumber(native:GetEntityId())]
        if not u or u.army ~= source or ids[u.id] then return end
        ids[u.id] = true
        selected[i] = u
    end
    local accepted = false
    if args.op == 7 and table.getn(selected)==0 and (args.option==0 or args.option==1) then
        army.auto = args.option == 1
        accepted = true
    else
        for _, u in ipairs(selected) do
            if apply(session,army,u,args) then
                accepted = true
                if args.op == 4 then break end
            end
        end
    end
    if accepted then
        LOG(string.format("HP O %d %d %d %d %d %.0f %d %d",
            GetGameTick(), source, args.op, args.option, table.getn(selected), args.target,
            math.floor(args.x+0.5), math.floor(args.z+0.5)))
    end
end
