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
    self.DamageSites = {}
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
    if self.UnitId == "uea0103" then
        self:SetIntelRadius("Radar", 65)
    end
    if self.UnitId == "uea0103" or self.UnitId == "uel0101" then
        self:EnableIntel("Radar")
    elseif self.UnitId == "uel0001" then
        self:EnableIntel("Omni")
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

local damageLayout = {
    uea0101 = {count = 1, slots = 4},
    uea0102 = {count = 1, slots = 6},
    uea0103 = {count = 1, slots = 4},
    uea0203 = {count = 2, slots = 9},
    ueb0101 = {count = 4, slots = 22},
    ueb0102 = {count = 2, slots = 32},
    ueb1101 = {count = 1, slots = 8},
    ueb1103 = {count = 2, slots = 12},
    ueb2101 = {count = 1, slots = 4},
    uel0001 = {count = 2, slots = 29, zones = 3},
    uel0101 = {count = 1, slots = 6},
    uel0103 = {count = 1, slots = 8},
    uel0104 = {count = 1, slots = 8},
    uel0105 = {count = 1, slots = 13},
    uel0201 = {count = 1, slots = 7},
    uel0202 = {count = 2, slots = 8},
}

local commanderZoneCount = {[0.75] = 1, [0.5] = 3, [0.25] = 2}

function methods:OnHealthChanged(current, previous)
    -- The engine reports quantized fractions. A single hit may skip bands.
    if current >= previous or (previous ~= 0.75 and previous ~= 0.5 and previous ~= 0.25) then
        return
    end
    local layout = damageLayout[self.UnitId]
    if not layout then
        return
    end
    local group = {}
    for i = 1, layout.count do
        local site = {}
        site.style = Random(1, 2)
        site.slot = Random(1, layout.slots)
        if layout.zones then
            local count = site.style == 1 and commanderZoneCount[previous] or 1
            site.zones = {}
            for j = 1, count do
                site.zones[j] = Random(1, layout.zones)
            end
        end
        group[i] = site
    end
    self.DamageSites[previous] = group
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

function methods:OnMotionVertEventChange(event, previous)
    local descentEnded = previous == "Down" and (event == "Top" or event == "Bottom")
    local takingOff = previous == "Bottom" and event == "Up"
    if aircraft[self.UnitId] and (descentEnded or takingOff) then
        self:EnableIntel("Vision")
    end
end

function methods:OnMotionHorzEventChange(event, previous)
    if self.UnitId == "uel0001" then
        return
    end
    if not aircraft[self.UnitId] and self.UnitId ~= "uel0105" and self.Blueprint.Physics.MotionType ~= "RULEUMT_Land" then
        return
    end
    -- A direct transition from Stopped to Stopping uses a marker for this tick.
    if previous == "Stopped" or (previous == "Stopping" and event ~= "Stopped") then
        attachMarker(self)
    end
    if event == "Stopping" or event == "Stopped" then
        removeMarker(self)
    end
end
