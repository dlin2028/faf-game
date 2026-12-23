local Hull = import('/lua/sim/Hull.lua').Hull
TypeClass = Prototype(Hull)

function TypeClass:OnStopBeingBuilt()
    Hull.OnStopBeingBuilt(self)
    import('/lua/sim/Site.lua').Foundation(self,1)
    self:Mark(true)
end

function TypeClass:OnHealthChanged(band,previous)
    if band>previous then
        self.breach = nil
    elseif previous<1 then
        self.breach = {side=Random(1,2),vent=Random(1,8),severity=1-band}
    end
end

function TypeClass:OnKilled(source,kind,overkill)
    -- A pressure release uses a bank of four vents on each generator.
    local banks = self:GetBlueprint().Economy.ProductionPerSecondEnergy or 0
    if banks>0 and not self.exhaustPort then
        local bank = Random(1,math.ceil(banks/20))
        self.exhaustPort = (bank-1)*4 + Random(1,4)
    end
    Hull.OnKilled(self,source,kind,overkill)
end

function TypeClass:OnStartBeingBuilt()
    import('/lua/sim/Site.lua').Foundation(self,1)
end
