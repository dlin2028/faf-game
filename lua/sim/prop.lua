Prop = Prototype(moho.entity_methods, moho.prop_methods)

function Prop:OnCreate()
    local spec = self:GetBlueprint()
    local hp = spec.Defense.MaxHealth
    self:SetMaxHealth(hp)
    self:SetHealth(nil, hp)
    self.MaxMassReclaim = spec.Economy.ReclaimMassMax
    self.MaxEnergyReclaim = spec.Economy.ReclaimEnergyMax
end

function Prop:OnReclaimed()
    self:Destroy()
end


function Prop:OnDamage(source,amount)
    if not self:BeenDestroyed() then
        self:AdjustHealth(source,-amount)
        if self:GetHealth() <= 0 then self:Destroy() end
    end
end

Tree = Prototype(Prop)
TreeGroup = Prototype(Prop)

local function topple(tree,x,y,z,impulse)
    if not tree.motor then
        tree.motor = tree:FallDown()
        moho.MotorFallDown.Whack(tree.motor,x,y,z,impulse,true)
        if not tree.alight then
            ForkThread(function()
                coroutine.yield(399)
                if not tree:BeenDestroyed() then tree:Destroy() end
            end)
        end
    end
end

-- Fires pulse out to neighbouring colliders twice. Each flame has its own
-- clock, so the random intervals interleave when a whole stand catches.
local function burn(tree)
    coroutine.yield(5)
    for phase=1,5 do
        if tree:BeenDestroyed() then return end
        if phase==4 then DamageArea(tree,tree:GetPosition(),1,1,'Fire',true) end
        coroutine.yield(30+Random(1,10))
    end
    if tree:BeenDestroyed() then return end
    tree.embers={{Random(),Random()}}
    topple(tree,tree.embers[1][1]*2-1,0,tree.embers[1][2]*2-1,0.25)
    coroutine.yield(50)
    if tree:BeenDestroyed() then return end
    for i=2,3 do tree.embers[i]={Random(),Random()} end
    DamageArea(tree,tree:GetPosition(),1,1,'Fire',true)
    coroutine.yield(100)
    if not tree:BeenDestroyed() then tree:Destroy() end
end

function Tree:OnDamage(source,amount,direction,kind)
    if self.motor or self.alight then return end
    if kind~='Force' and Random(1,8)==1 then
        self.alight = true
        ForkThread(burn,self)
    end
    Prop.OnDamage(self,source,amount)
    if self:BeenDestroyed() then return end
    if kind=='Force' then
        topple(self,direction[1],direction[2],direction[3],1)
    end
end

function Tree:OnCollision(unit,x,y,z,depth)
    topple(self,x,y,z,depth)
end

function TreeGroup:OnCollision()
    import('/lua/sim/Forest.lua').Split(self)
end

function TreeGroup:OnDamage(source,amount,direction,kind)
    if kind=='Force' or Random(1,10)==1 then
        self:OnCollision()
    end
end
