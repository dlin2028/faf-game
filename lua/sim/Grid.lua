-- A short power connection reduces the sensor's maintenance. Each end
-- contributes a cable. Both sets of supports exist in the simulation.
local Support=Prototype(moho.entity_methods)
local discounts={ueb1101=1.25,ueb1201=2.5,uab1101=1.25}

local function anchors(sensor,plant)
    local a,b=sensor:GetPosition(),plant:GetPosition()
    local r,p=sensor:GetBlueprint(),plant:GetBlueprint()
    local dx,dz=b[1]-a[1],b[3]-a[3]
    local x=math.abs(dx)>math.abs(dz)
    local s=(x and dx or dz)>0 and 1 or -1
    local scale=p.Physics.SkirtSizeX
    if sensor:GetUnitId()=='ueb0101' or sensor:GetUnitId()=='ueb0102' then
        local width=r.Physics.SkirtSizeX
        return a[1]+(x and s*r.SizeX/2 or dx*r.SizeX/width),
               a[3]+(x and dz*r.SizeZ/width or s*r.SizeZ/2),
               b[1]-(x and s*p.SizeX/2 or 0),
               b[3]-(x and 0 or s*p.SizeZ/2),b[2]-a[2],x
    end
    local ax=a[1]+(x and s*r.SizeX/2 or 0)
    local az=a[3]+(x and 0 or s*r.SizeZ/2)
    local bx=b[1]-(x and s*p.SizeX/2 or dx*p.SizeX/scale)
    local bz=b[3]-(x and dz*p.SizeZ/scale or s*p.SizeZ/2)
    return ax,az,bx,bz,b[2]-a[2],x
end

local function line(sensor,plant)
    local ax,az,bx,bz,dy,horizontal=anchors(sensor,plant)
    local mx,mz=(ax+bx)/2,(az+bz)/2
    local dx,dz=bx-ax,bz-az
    if (dx==0 or dz==0) and (dx<0 or sensor:GetBlueprint().Physics.SkirtSizeX==plant:GetBlueprint().Physics.SkirtSizeX) then
        local sign=Random()>0.5 and 1 or -1
        local scale=sign*0.1225/math.sqrt(dx*dx+dy*dy+dz*dz)
        ax,az=ax+dz*scale,az-dx*scale
        bx,bz=bx-dz*scale,bz+dx*scale
    end
    if horizontal then return {{ax,az},{mx,az},{mx,bz},{bx,bz}} end
    return {{ax,az},{ax,mz},{bx,mz},{bx,bz}}
end

local function arc(sensor,plant)
    local ax,az,bx,bz,dy=anchors(sensor,plant)
    local dx,dz=bx-ax,bz-az
    -- Two draws per arc. Only the second affects the horizontal bend
    -- in the layouts measured so far.
    Random()
    local sign=Random()>0.5 and 1 or -1
    local points={{ax,az}}
    for i,bend in ipairs({0.27,0.39,0.27}) do
        local shift=sign*0.35*bend
        points[table.getn(points)+1]={ax+dx*i/4+dz*shift,az+dz*i/4-dx*shift+dy*sign*bend}
    end
    points[table.getn(points)+1]={bx,bz}
    return points
end

local function support(link,owner)
    local item=Support()
    _c_CreateEntity(item,owner and {Owner=owner} or nil)
    table.insert(link.posts,item)
    return item
end

local function cable(link,sensor,plant)
    local route=sensor:GetUnitId()=='uab3101' and arc or line
    local points=route(sensor,plant)
    local posts={support(link),support(link)}
    for i=2,table.getn(points)-1 do
        table.insert(posts,i,support(link,sensor))
    end
    for i,p in ipairs(points) do
        local x,z=p[1],p[2]
        points[i]={x,GetSurfaceHeight(x,z)+0.05,z}
        Warp(posts[i],points[i])
    end
    for i=2,table.getn(posts)-1 do
        local a,b=points[i],points[i+1]
        local x,y,z=a[1]-b[1],a[2]-b[2],a[3]-b[3]
        local length=math.sqrt(x*x+y*y+z*z)
        if length>0 then posts[i]:SetOrientation(OrientFromDir({x/length,y/length,z/length}),true) end
    end
end

local function refresh(sensor,load)
    for _,link in pairs(sensor.links) do load=load-link.discount end
    sensor:SetConsumptionPerSecondEnergy(load)
end

function Connect(sensor,plant,load)
    local discount=discounts[plant:GetUnitId()]
    if not discount then return end
    sensor.links=sensor.links or {}
    if sensor.links[plant] then return end
    local link={discount=discount,posts={}}
    sensor.links[plant]=link
    refresh(sensor,load)
    ForkThread(function()
        if sensor.links[plant]~=link then return end
        cable(link,sensor,plant)
        cable(link,sensor,plant)
    end)
end

function Disconnect(sensor,plant,load)
    local link=sensor.links[plant]
    if not link then return end
    sensor.links[plant]=nil
    for _,post in ipairs(link.posts) do post:Destroy() end
    if not sensor:BeenDestroyed() then refresh(sensor,load) end
end

-- Power to a factory has a single connector per generator.
function Supply(factory,plant)
    factory.links=factory.links or {}
    if factory.links[plant] then return end
    local link={discount=0,posts={}}
    factory.links[plant]=link
    ForkThread(function()
        if factory.links[plant]==link then cable(link,factory,plant) end
    end)
end
