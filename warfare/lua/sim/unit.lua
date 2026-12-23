local methods = {}
local weapon = import("/lua/sim/Weapon.lua").Weapon

Unit = {
    __index = function(self, key)
        return methods[key] or moho.unit_methods[key] or moho.entity_methods[key]
    end,
}

function methods:GetWeaponClass()
    return weapon
end

local anchor = {__index = moho.entity_methods}

local function attachMarker(unit)
    local marker = _c_CreateEntity(setmetatable({}, anchor), {})
    marker:AttachTo(unit, -1)
    unit.marker = marker
end

local function removeMarker(unit)
    if unit.marker then
        unit.marker:Destroy()
        unit.marker = nil
    end
end

local funded = {}

local function grant(army, tick)
    while GetGameTick() < tick do
        coroutine.yield(tick - GetGameTick())
    end
    SetArmyEconomy(army, 650, 4000)
end

function methods:OnCreate()
    self.Blueprint = self:GetBlueprint()
    self.UnitId = self:GetUnitId()
    self.Army = self:GetArmy()
    self.EntityId = self:GetEntityId()
    self.Dead = false
end

function methods:OnStopBeingBuilt()
    if self.UnitId == "uel0001" then
        self:SetProductionPerSecondMass(1)
        self:SetProductionPerSecondEnergy(20)
        if not funded[self.Army] then
            funded[self.Army] = true
            -- The next economy update publishes the grant on the fifth beat.
            ForkThread(grant, self.Army, GetGameTick() + 4)
        end
    elseif self.UnitId == "ueb1101" then
        self:SetProductionPerSecondEnergy(20)
    elseif self.UnitId == "ueb1103" then
        self:SetConsumptionPerSecondEnergy(2)
        self:SetConsumptionActive(true)
        self:SetProductionPerSecondMass(2)
    end
    self:SetProductionActive(true)

    local intel = self.Blueprint.Intel
    if intel and intel.VisionRadius and intel.VisionRadius > 0 then
        self:EnableIntel("Vision")
    end
    if self.UnitId == "ueb1101" or self.UnitId == "ueb1103" then
        attachMarker(self)
    end
end

function methods:IsDead()
    return self.Dead or self:BeenDestroyed()
end

function methods:CheckCanBeKilled()
    return not self.Dead
end

function methods:SetDead()
    self.Dead = true
end

function methods:OnDamage(source, amount, direction, kind)
    if self:IsDead() then
        return
    end
    self:AdjustHealth(source, -amount)
    if self:GetHealth() <= 0 then
        self:Kill(source, kind, 0)
    end
end

function methods:OnKilled()
    self:Destroy()
end

function methods:OnDestroy()
    removeMarker(self)
end

local aircraft = {
    uea0101 = true,
    uea0102 = true,
    uea0103 = true,
    uea0203 = true,
}

function methods:OnMotionHorzEventChange(event, previous)
    local flying = aircraft[self.UnitId]
    if self.UnitId == "uel0001" then
        return
    end
    if not flying and self.UnitId ~= "uel0105" and self.Blueprint.Physics.MotionType ~= "RULEUMT_Land" then
        return
    end
    if event == "Stopped" then
        removeMarker(self)
    elseif previous == "Stopped" then
        if flying then
            self:EnableIntel("Vision")
        end
        attachMarker(self)
    end
end
