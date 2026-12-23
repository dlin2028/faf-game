-- A deployment sends two pressure waves across the landing zone, followed
-- by a hot outer rim. Both height and timing matter at the edge of a band.
local bands = {
    {19, 0.1, 11, 100, 'Force'},
    {20, 0.1, 11, 100, 'Force'},
    {22, 11, 20, 1, 'Force'},
    {23, 11, 20, 1, 'Force'},
    {29, 20, 27, 1, 'Fire'},
}

local function land(signal, start)
    local center = signal:GetPosition()
    local base = {center[1], center[2]-3.35, center[3]}
    for i,band in ipairs(bands) do
        while GetGameTick() < start+band[1] do coroutine.yield(1) end
        if signal:BeenDestroyed() then return end
        if i==1 then signal:SetScale(1+Random()*0.25) end
        DamageRing(signal:GetLauncher(), i==1 and base or center,
                   band[2],band[3],band[4],band[5],false,false)
    end
end

Beacon = Prototype(moho.entity_methods, moho.projectile_methods)
function Beacon:OnCreate()
    self:SetMaxHealth(1)
    self:SetHealth(nil,1)
    -- Measured angular velocity in radians / second (about 50 degrees/s).
    self:SetLocalAngularVelocity(0, 0.8726646248, 0)
    ForkThread(land,self,GetGameTick())
end
function Beacon:OnImpact()
    self:Destroy()
end

Bolt = Prototype(moho.entity_methods,moho.projectile_methods)
function Bolt:OnCreate()
    self:SetMaxHealth(1)
    self:SetHealth(nil,1)
end
function Bolt:OnImpact(kind, target)
    if target and not target:BeenDestroyed() then
        Damage(self:GetLauncher(),self:GetPosition(),target,self.damage or 100,'Normal')
    end
    self:Destroy()
end
