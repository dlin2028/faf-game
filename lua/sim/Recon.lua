-- Choose a possible enemy start and connect it to the scout with the map's
-- land navigation graph. Orders are appended after the factory rally point.
local function distance(a,b)
    local dx,dz=a[1]-b[1],a[3]-b[3]
    return math.sqrt(dx*dx+dz*dz)
end

local function nearest(graph,point)
    local best,d
    for key,node in pairs(graph) do
        local r=distance(point,node.position)
        if not d or r<d or (r==d and key<best) then best,d=key,r end
    end
    return best
end

local function route(graph,a,b)
    local start,goal=nearest(graph,a),nearest(graph,b)
    local points={b}
    if not start or not goal or start==goal then return points end
    local todo={[start]=0}
    local cost={[start]=0}
    local parent={}
    local split=string.gmatch or string.gfind
    while true do
        local key,low
        for id,priority in pairs(todo) do
            if not low or priority<low or (priority==low and id<key) then key,low=id,priority end
        end
        if not key then break end
        if key==goal then
            local n=parent[goal]
            while n and n~=start do
                table.insert(points,1,graph[n].position)
                n=parent[n]
            end
            break
        end
        todo[key]=nil
        local node=graph[key]
        for adj in split(node.adjacentTo or '','%S+') do
            local v=graph[adj]
            if v then
                local nextCost=cost[key]+100+distance(node.position,v.position)
                if not cost[adj] or nextCost<cost[adj] then
                    parent[adj]=key
                    cost[adj]=nextCost
                    todo[adj]=nextCost+distance(v.position,graph[goal].position)
                end
            end
        end
    end
    return points
end

local function dispatch(brain,u)
    if u:BeenDestroyed() then return end
    local graph={}
    local bases={}
    for key,node in pairs(Scenario.MasterChain._MASTERCHAIN_.Markers) do
        if node.type=='Land Path Node' then graph[key]=node
        elseif key~=brain.Name and string.find(key,'^ARMY_%d+$') then
            table.insert(bases,node.position)
        end
    end
    local n=table.getn(bases)
    if n==0 then return end
    local i=(brain.surveyed or 0)%n+1
    brain.surveyed=i
    for _,point in ipairs(route(graph,u:GetPosition(),bases[i])) do
        IssueMove({u},point)
    end
end

function Assign(brain,scout)
    ForkThread(function()
        local wait=50-(GetGameTick()-11)%50
        coroutine.yield(wait+1)
        dispatch(brain,scout)
    end)
end
