-- Shield emitters leave their field entity bound to the building even
-- after a power failure. Only the active shell absorbs damage.
local Shield = Prototype(moho.entity_methods,moho.shield_methods)
local Indicator = Prototype(moho.entity_methods)

local function disable(s)
    if s.glow then
        s.glow:Destroy()
        s.glow=nil
        s:SetCollisionShape('None')
    end
end

function Shield:OnGetDamageAbsorption(source,amount)
    if not self.glow then return 0 end
    return math.min(amount,self:GetHealth())
end

function Shield:OnDamage(source,amount)
    if not self.glow then return end
    self:AdjustHealth(source,-math.min(amount,self:GetHealth()))
    if self:GetHealth()<=0 then disable(self) end
end

local function power(owner,s,profile)
    if owner:BeenDestroyed() then return end
    owner:SetConsumptionPerSecondEnergy(profile.load)
    owner:SetConsumptionActive(true)
    s.glow=Indicator()
    _c_CreateEntity(s.glow,{Owner=owner})
    s.glow:AttachTo(s,-1)
    s:SetCollisionShape('Sphere',0,0,0,profile.radius)
    local starved=0
    while not owner:BeenDestroyed() and s.glow do
        coroutine.yield(1)
        if owner:BeenDestroyed() or s:BeenDestroyed() then break end
        starved=owner:GetResourceConsumed()<1 and (starved+1) or 0
        if starved>=2 then disable(s) end
    end
end

function Install(owner,profile)
    local s=Shield()
    owner.MyShield=s
    _c_CreateShield(s,{Owner=owner})
    s:AttachTo(owner,0)
    s:SetParentOffset({0,profile.offset,0})
    s:SetMaxHealth(profile.hp)
    s:SetHealth(nil,profile.hp)
    ForkThread(power,owner,s,profile)
end

function Remove(owner)
    local s=owner.MyShield
    if s and not s:BeenDestroyed() then
        disable(s)
        s:Destroy()
    end
end
