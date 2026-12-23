-- Orbital equipment occupies the commander's back slot. Charge normal
-- construction costs as each tick of work is supplied by the economy.
EnhanceTask=Prototype(moho.ScriptTask_Methods)
local tiers={OrbitalBombardment=1,OrbitalBombardmentHeavy=2}

function EnhanceTask:OnCreate(data)
    local u=self:GetUnit()
    local tier=tiers[data.Enhancement]
    if not u or u:GetUnitId()~='xnl0001' or tier~=(u.battery or 0)+1 then return end
    local cfg=u:GetBlueprint().Enhancements[data.Enhancement]
    self.actor=u
    self.tier=tier
    u.WorkProgress=0
    u.WorkItemBuildTime=cfg.BuildTime
    u:SetUnitState('Enhancing',true)
    u:SetImmobile(true)
    u:SetConsumptionPerSecondMass(cfg.BuildCostMass*u:GetBuildRate()/cfg.BuildTime)
    u:SetConsumptionPerSecondEnergy(cfg.BuildCostEnergy*u:GetBuildRate()/cfg.BuildTime)
    u:SetConsumptionActive(true)
    u.upgrading=true
    u:NotifyPanel()
end

function EnhanceTask:TaskTick()
    local u=self.actor
    if not u or u:BeenDestroyed() or u.dying then return -3 end
    if u.WorkProgress<1-1e-9 then
        local increment=u:GetResourceConsumed()*u:GetBuildRate()/(10*u.WorkItemBuildTime)
        u.WorkProgress=math.min(1,u.WorkProgress+increment)
        u:SetWorkProgress(u.WorkProgress)
        return 1
    end
    u.battery=self.tier
    if u.ship and not u.ship:BeenDestroyed() then u.ship.escort=u end
    u:ShowBone('Orbital Bombardment',true)
    u:AddCommandCap('RULEUCC_Tactical')
    u:AddCommandCap('RULEUCC_SiloBuildTactical')
    if self.tier==2 then u:GetWeapon(5):ChangeProjectileBlueprint('/signals/heavy_proj.bp') end
    u:GetWeapon(5):SetEnabled(true)
    if self.tier==1 then u:SetAutoMode(true) end
    return -1
end

function EnhanceTask:OnDestroy()
    local u=self.actor
    if not u or u:BeenDestroyed() then return end
    u:SetConsumptionActive(false)
    u:SetConsumptionPerSecondMass(0)
    u:SetConsumptionPerSecondEnergy(0)
    u:SetWorkProgress(0)
    u.WorkProgress=nil
    u.WorkItemBuildTime=nil
    u:SetImmobile(false)
    u:SetUnitState('Enhancing',false)
    u.upgrading=false
    u:NotifyPanel()
end
