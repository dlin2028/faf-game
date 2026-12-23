local emitter = Prototype(moho.weapon_methods)
local bank = setmetatable({}, {__call = function(_,unit)
    local weapon = emitter()
    weapon.source = unit
    return weapon
end})

function emitter:OnCreate()
    self:SetEnabled(self:GetBlueprint().Label == 'Pulse')
    self:SetFireTargetLayerCaps(self:GetBlueprint().FireTargetLayerCapsTable.Land)
    if self:GetBlueprint().Label=='Pulse' then
        self.mount = CreateAimController(self,'Direct','Pivot','Cradle','Nozzle')
        moho.AimManipulator.SetFiringArc(self.mount,-180,180,90,-90,90,90)
    end
    self:SetTargetingPriorities({categories.ALLUNITS})
end
function emitter:OnFire()
    local shot = self:CreateProjectile('Nozzle')
    if shot then shot.damage = self:GetBlueprint().Damage end
end

TypeClass = Prototype(import('/lua/sim/Hull.lua').Hull)
function TypeClass:GetWeaponClass(label)
    return bank
end

function TypeClass:OnStopBeingBuilt(builder)
    local cfg = self:GetBlueprint().Economy
    import('/lua/sim/Hull.lua').Hull.OnStopBeingBuilt(self)
    if not builder then
        local brain = self:GetAIBrain()
        ForkThread(function()
            coroutine.yield(5)
            if not self:BeenDestroyed() then
                brain:GiveResource('MASS', cfg.StorageMass)
                brain:GiveResource('ENERGY', 4000)
            end
        end)
    end
end

-- A breach has two independent vents. The number of jet settings is
-- determined by the previous damage band and the side of the hull.
function TypeClass:OnHealthChanged(band,previous)
    if band>previous then self.vents=nil return end
    if previous>=1 then return end
    self.vents={}
    for i=1,2 do
        local vent={side=Random(1,2),port=Random(1,29),jets={}}
        local count=1
        if vent.side==1 then
            if previous==0.50 then count=3
            elseif previous==0.25 then count=2 end
        end
        for j=1,count do vent.jets[j]=Random(1,3) end
        self.vents[i]=vent
    end
end

function TypeClass:OnKilled()
    self.dying=true
    import('/lua/sim/Rupture.lua').Start(self)
end

-- The arm and the weapon share a pivot. Transfer its angles before
-- reenabling weapon targeting, including between queued builds.
function TypeClass:OnStopBuild(target)
    self:GetWeapon(1):SetEnabled(true)
    local turret=self:GetWeapon(1).mount
    moho.AimManipulator.SetEnabled(turret,true)
    moho.AimManipulator.SetHeadingPitch(turret,moho.BuilderArmManipulator.GetHeadingPitch(self.arm))
    import('/lua/sim/Hull.lua').Hull.OnStopBuild(self)
    local brain=self:GetAIBrain()
    if brain.jobs then import('/lua/sim/Planner.lua').Next(brain,self) end
end

function TypeClass:OnStartBuild(target)
    self:GetWeapon(1):SetEnabled(false)
    local turret=self:GetWeapon(1).mount
    moho.AimManipulator.SetEnabled(turret,false)
    if not self.arm then
        self.arm=CreateBuilderArmController(self,'Pivot','Cradle','Nozzle')
        moho.BuilderArmManipulator.SetAimingArc(self.arm,-180,180,90,-90,90,90)
    end
    moho.BuilderArmManipulator.SetHeadingPitch(self.arm,moho.AimManipulator.GetHeadingPitch(turret))
    return import('/lua/sim/Hull.lua').Hull.OnStartBuild(self,target)
end
