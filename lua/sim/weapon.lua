local gun = {}
function gun:OnCreate()
    local spec = self:GetBlueprint()
    self.aim = CreateAimController(self, 'Pulse', spec.TurretBoneYaw, spec.TurretBonePitch, spec.TurretBoneMuzzle)
    local pitch=spec.TurretPitch or 0
    local span=spec.TurretPitchRange
    local yaw=spec.TurretYawRange
    self.aim:SetFiringArc(-yaw,yaw,spec.TurretYawSpeed,pitch-span,pitch+span,spec.TurretPitchSpeed)
    self.aim:SetEnabled(true)
    self:SetFireControl('Pulse')
    self:SetEnabled(true)
    self:SetFireTargetLayerCaps(1)
    local priority={}
    for _,expression in ipairs(spec.TargetPriorities) do
        table.insert(priority,ParseEntityCategory(expression))
    end
    self:SetTargetingPriorities(priority)
end

local function launch(self)
    local spec=self:GetBlueprint()
    if (spec.MuzzleChargeDelay or 0)>0 then
        coroutine.yield(10*spec.MuzzleChargeDelay)
        -- A tank can be destroyed while the emitter is charging.
        if self:BeenDestroyed() then return end
    end
    -- A shot already scheduled when construction began completes
    -- in the deferred pass and starts the ordinary reload cycle.
    self.interrupted=false
    local bolt=self:CreateProjectile(spec.TurretBoneMuzzle)
    if bolt then
        bolt.power=spec.Damage
        bolt:SetMaxHealth(1)
        bolt:SetHealth(bolt, 1)
        if (spec.RackRecoilDistance or 0)<0 then
            -- Snap back on discharge and extend over the next eight ticks.
            if self.slide then moho.manipulator_methods.Destroy(self.slide) end
            self.slide=CreateSlider(bolt:GetLauncher(),spec.TurretBonePitch)
            self.slide:SetGoal(0,0,spec.RackRecoilDistance):SetSpeed(-1)
            coroutine.yield(2)
            if self:BeenDestroyed() then return end
            self.slide:SetGoal(0,0,0):SetSpeed(2.5)
        end
    end
end

function gun:OnGotTarget()
    self.interrupted=false
end

function gun:OnFire()
    -- A fresh target primes the weapon in OnGotTarget. For a retained
    -- target the first signal after building restores that state instead.
    if self.interrupted then
        self.interrupted=false
        return
    end
    ForkThread(launch,self)
end

Weapon = {__index=function(self, key) return gun[key] or moho.weapon_methods[key] end}
