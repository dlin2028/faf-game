local gun = {}
function gun:OnCreate()
    local spec = self:GetBlueprint()
    self.aim = CreateAimController(self, 'Pulse', spec.TurretBoneYaw, spec.TurretBonePitch, spec.TurretBoneMuzzle)
    local pitch=spec.TurretPitch or 0
    local span=spec.TurretPitchRange
    self.aim:SetFiringArc(-180,180,spec.TurretYawSpeed,pitch-span,pitch+span,spec.TurretPitchSpeed)
    self.aim:SetEnabled(true)
    self:SetFireControl('Pulse')
    self:SetEnabled(true)
    self:SetFireTargetLayerCaps(1)
    self:SetTargetingPriorities({categories.ALLUNITS})
end

local function launch(self)
    local bolt = self:CreateProjectile(self:GetBlueprint().TurretBoneMuzzle)
    if bolt then
        bolt.power=self:GetBlueprint().Damage
        bolt:SetMaxHealth(1)
        bolt:SetHealth(bolt, 1)
    end
end

function gun:OnFire() ForkThread(launch,self) end

Weapon = {__index=function(self, key) return gun[key] or moho.weapon_methods[key] end}
