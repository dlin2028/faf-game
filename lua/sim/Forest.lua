-- A grove is one collider until it is hit. Breakup creates independent
-- reclaimable props in the parent frame. All coordinates in the transform
-- below are integers scaled by Q. Splitting the product at 16 bits keeps
-- the low bits exact even when the Lua number is a double.
local offsets = import('/lua/sim/ForestOffsets.lua').Layouts
local floor = math.floor
local Q, limb = 4294967296, 65536

local function product(a,b)
    local ah,bh = floor(a/limb),floor(b/limb)
    local al,bl = a-ah*limb,b-bh*limb
    return ah*bh+floor((ah*bl+al*bh+floor(al*bl/limb))/limb)
end

local function compose(a,b)
    local x,y,z,w = a[1],a[2],a[3],a[4]
    local i,j,k,l = b[1],b[2],b[3],b[4]
    return {
        product(w,i)+product(x,l)+product(y,k)-product(z,j),
        product(w,j)-product(x,k)+product(y,l)+product(z,i),
        product(w,k)+product(x,j)-product(y,i)+product(z,l),
        product(w,l)-product(x,i)-product(y,j)-product(z,k),
    }
end

local function unit(q)
    -- For a nearly unit quaternion, compute the small correction to Q
    -- separately. A rounded square root could otherwise be one bit high.
    local e = -Q
    for i=1,4 do e=e+product(q[i],q[i]) end
    local d = floor(math.sqrt((Q+e)*Q))-Q
    if 2*d+math.ceil(d*d/Q)>e then d=d-1 end
    local inv = Q-d+floor(d*d/(Q+d))
    for i=1,4 do q[i]=product(q[i],inv)/Q end
    return q
end

local function location(p,o,t)
    local x,y,z,w = o[1],o[2],o[3],o[4]
    local a,b,c = t[2],t[3],t[4]
    local u = 2*(product(y,c)-product(z,b))
    local v = 2*(product(z,a)-product(x,c))
    local r = 2*(product(x,b)-product(y,a))
    return p[1]+(a+product(w,u)+product(y,r)-product(z,v))/Q,
           p[2]+(b+product(w,v)+product(z,u)-product(x,r))/Q,
           p[3]+(c+product(w,r)+product(x,v)-product(y,u))/Q
end

-- The simulator converts between Z-up and Y-up around the parent turn.
-- Composing inverse turns first would round the intermediate axes differently.
local turn = 3037000448
local up,back = {-turn,0,0,turn},{turn,0,0,turn}

function Split(group)
    if group:BeenDestroyed() then return end
    local id = string.lower(group:GetBlueprint().BlueprintId)
    local root = assert(string.match(id,'^(.-/)groups/'))
    local p,q = group:GetPosition(),group:GetOrientation()
    local o = {q[1]*Q,q[2]*Q,q[3]*Q,q[4]*Q}
    local convert = compose(compose(o,back),{-o[1],-o[2],-o[3],o[4]})
    for _,t in ipairs(assert(offsets[id],id)) do
        local x,y,z = location(p,o,t)
        local tree = CreatePropHPR(root..t[1]..'_prop.bp',x,y,z,0,0,0)
        local localTurn = compose(up,{t[5],t[6],t[7],t[8]})
        tree:SetOrientation(unit(compose(convert,compose(o,localTurn))),true)
    end
    group:Destroy()
end
