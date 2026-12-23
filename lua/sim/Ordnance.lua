local projectile=Prototype(moho.entity_methods,moho.projectile_methods)
function projectile:OnCreate()
    self.fx=import('/lua/sim/Impact.lua')
end
Round=Prototype(projectile)
function Round:OnImpact(kind,target)
    self.fx.Strike(self,kind,1)
    if target and not target:BeenDestroyed() then
        Damage(self:GetLauncher(),self:GetPosition(),target,self.damage,'Normal')
    end
    self:Destroy()
end

Charge=Prototype(projectile)
function Charge:OnImpact(kind)
    self.fx.Strike(self,kind,2.4)
    self.fx.Light(self,-1,1.1+Random()*.5,Random(40,65))
    local from=self:GetLauncher()
    if from and not from:BeenDestroyed() then
        local brain=from:GetAIBrain()
        local p=self:GetPosition()
        local demand=1250
        local mobile=categories.MOBILE-categories.COMMAND-categories.UNTARGETABLE
        for _,target in ipairs(brain:GetUnitsAroundPoint(mobile,p,self.radius,'Enemy')) do
            demand=math.max(demand,target:GetHealth())
        end
        local amount=math.min(demand,self.damage,math.max(1250,brain:GetEconomyStored('ENERGY')*.9/6))
        local drain=CreateEconomyEvent(from,6*amount,0,.1)
        ForkThread(function()
            while not from:BeenDestroyed() and not EconomyEventIsDone(drain) do coroutine.yield(1) end
            RemoveEconomyEvent(from,drain)
        end)
        DamageArea(from,p,self.radius,amount,'Overcharge',false,false)
    end
    self:Destroy()
end

Missile=Prototype(projectile)
function Missile:OnCreate()
    projectile.OnCreate(self)
    self:SetMaxHealth(1)
    self:SetHealth(nil,1)
    self:SetCollisionShape('Sphere',0,0,0,3)
    self:SetLifetime(100)
    self:SetDestroyOnWater(true)
    local point=self:GetCurrentTargetPosition()
    local x,z=point[1]+(Random()*20-10),point[3]+(Random()*20-10)
    local aim={x,GetSurfaceHeight(x,z),z}
    local vent=CreateAttachedEmitter(self,-1,self:GetArmy(),'/effects/emitters/vent_emit.bp')
    moho.IEffect.ScaleEmitter(vent,1.6)
    ForkThread(function()
        -- Ground tracking selects the first aim point separately from
        -- the terminal strike area. A precise lock has zero dispersion.
        local spread=self:GetBlueprint().Physics.TrackTargetGroundFuzziness or 0
        local tx=point[1]+(Random()-.5)*spread
        local tz=point[3]+(Random()-.5)*spread
        self:SetNewTargetGround({tx,GetSurfaceHeight(tx,tz),tz})
        self:SetTurnRate(10)
        coroutine.yield(1)
        if self:BeenDestroyed() then return end
        self:SetTurnRate(200)
        local p=self:GetPosition()
        self:SetNewTargetGround({p[1],p[2]-70,p[3]})
        coroutine.yield(29)
        if self:BeenDestroyed() then return end
        self:SetNewTargetGround({x,self:GetPosition()[2],z})
        coroutine.yield(3)
        while not self:BeenDestroyed() do
            p=self:GetPosition()
            local remaining=VDist2(p[1],p[3],x,z)
            if remaining>250 then
                self:Cruise(65,300,1)
                coroutine.yield(7)
            elseif remaining>60 then
                self:Cruise(22,300,.4)
                coroutine.yield(12)
            elseif remaining>25 then
                self:SetNewTargetGround(aim)
                self:Cruise(18,50,1)
                coroutine.yield(3)
            else
                self:SetNewTargetGround(aim)
                self:Cruise(18,90,1)
                return
            end
        end
    end)
end
function Missile:Cruise(speed,rate,weave)
    self:SetTurnRate(rate)
    self:SetMaxSpeed(speed)
    self:SetVelocity(speed)
    self:ChangeZigZagFrequency(weave)
end
function Missile:OnImpact(kind,target)
    local from=self.instigator or self:GetLauncher()
    if not from or from:BeenDestroyed() then from=self end
    DamageArea(from,self:GetPosition(),self.radius,self.damage,'Normal',false,false)
    self.fx.Strike(self,kind,5,self.radius,target)
    DamageArea(self,self:GetPosition(),3*self.radius,1,'Force',true)
    self:PlaySound(Sound{Bank='Kiln',Cue='Rupture'})
    self:Destroy()
end

local function available(u)
    return not u:IsOverchargePaused() and u:GetAIBrain():GetEconomyStored('ENERGY')>=7500
end
local function auto(u)
    local active=u.automatic and available(u) and not u.manual
    u:GetWeapon(3):SetEnabled(active or false)
    moho.AimManipulator.SetEnabled(u:GetWeapon(3).mount,active or false)
    moho.AimManipulator.SetEnabled(u:GetWeapon(1).mount,not active and not u.manual)
    u:GetWeapon(1):SetEnabled(not active and not u.manual)
end

function Toggle(u)
    u.automatic=not u.automatic
    auto(u)
    if u.automatic and not u.monitor then
        u.monitor=true
        ForkThread(function()
            while not u:BeenDestroyed() and u.automatic do
                auto(u)
                coroutine.yield(2)
            end
            u.monitor=nil
        end)
    end
end

local mounts={
    xnl0001={'Abb1','ElbowR','Muzzle1'},
    xnl0201={'Turret','Pitch','Muzzle'},
    xnb2101={'Turret_Yaw','Turret_Pitch','Muzzle04'},
}
local gun=Prototype(moho.weapon_methods)
local function constructor(kind)
    return setmetatable({}, {__call=function(_,u)
        local w=kind()
        w.owner=u
        return w
    end})
end
function gun:OnCreate()
    self:SetFireTargetLayerCaps('Land|Seabed|Water')
    self:SetTargetingPriorities({categories.MOBILE,categories.STRUCTURE,categories.ALLUNITS})
    self.joints=mounts[self.owner:GetUnitId()]
    self.mount=CreateAimController(self,'Direct',unpack(self.joints))
    local speed=self.owner:GetUnitId()=='xnl0001' and 90 or 170
    local primary=self:GetBlueprint().Label=='MainGun'
    local arc=primary and 90 or 60
    moho.AimManipulator.SetFiringArc(self.mount,-180,180,speed,-arc,arc,primary and speed or 30)
    if primary and self.owner:GetUnitId()=='xnl0001' then
        self.slide=CreateSlider(self.owner,'Rack1')
    end
end
function gun:OnFire()
    local bolt=self:CreateProjectile(self.joints[3])
    if bolt then
        bolt.damage=self:GetBlueprint().Damage
        self.owner:PlaySound(Sound{Bank='Kiln',Cue='Pulse'})
        if self.slide then
            bolt.fx.Light(self.owner,'Muzzle1',1.6,4)
            local slider=moho.SlideManipulator
            slider.SetGoal(self.slide,0,0,-1)
            slider.SetSpeed(self.slide,-1)
            ForkThread(function()
                coroutine.yield(1)
                if not self.owner:BeenDestroyed() then
                    slider.SetGoal(self.slide,0,0,0)
                    slider.SetSpeed(self.slide,1.25)
                end
            end)
        end
    end
end

local cannon=Prototype(gun)
function cannon:OnCreate()
    gun.OnCreate(self)
    self:SetEnabled(false)
    moho.AimManipulator.SetEnabled(self.mount,false)
end
function cannon:OnEnableWeapon()
    local u=self.owner
    moho.AimManipulator.SetHeadingPitch(self.mount,moho.AimManipulator.GetHeadingPitch(u:GetWeapon(1).mount))
    moho.AimManipulator.SetEnabled(self.mount,true)
    u.manual=available(u)
    auto(u)
    self:SetEnabled(true)
end
function cannon:OnDisableWeapon()
    self:SetEnabled(false)
    moho.AimManipulator.SetEnabled(self.mount,false)
    local primary=self.owner:GetWeapon(1)
    moho.AimManipulator.SetHeadingPitch(primary.mount,moho.AimManipulator.GetHeadingPitch(self.mount))
    self.owner.manual=false
    auto(self.owner)
end
function cannon:OnFire()
    local u=self.owner
    local bp=self:GetBlueprint()
    if available(u) then
        local bolt=self:CreateProjectile(self.joints[3])
        if bolt then
            bolt.damage=bp.Damage
            bolt.radius=bp.DamageRadius
            bolt.fx.Light(u,'Muzzle1',3.2,6)
            u:PlaySound(Sound{Bank='Kiln',Cue='Pulse'})
            local fired=GetGameTick()
            self.lastShot=fired
            ForkThread(function()
                if u:BeenDestroyed() then return end
                u:SetOverchargePaused(true)
                self:OnDisableWeapon()
                coroutine.yield(1+math.floor(10/bp.RateOfFire+.5))
                if u:BeenDestroyed() then return end
                u:SetOverchargePaused(false)
                -- The manual sight retains its lock for three seconds after recharge.
                if bp.OverChargeWeapon then
                    coroutine.yield(31)
                    if not u:BeenDestroyed() and not u.manual and self.lastShot==fired then
                        self:ResetTarget()
                    end
                end
            end)
            return
        end
    end
    self:OnDisableWeapon()
end

local special=Prototype(moho.weapon_methods)
function special:OnCreate()
    self:SetEnabled(false)
end
local reactor=Prototype(special)
function reactor:Detonate()
    local u,bp=self.owner,self:GetBlueprint()
    local center=u:GetPosition()
    DamageArea(u,center,bp.NukeInnerRingRadius,bp.NukeInnerRingDamage,'BlackholeDeathNuke',true,true)
    DamageArea(u,center,bp.NukeOuterRingRadius,bp.NukeOuterRingDamage,'BlackholeDeathNuke',true,true)
end

local launcher=Prototype(moho.weapon_methods)
function launcher:OnCreate()
    self:SetFireTargetLayerCaps('Land|Water|Seabed')
end
function launcher:Launch(point)
    local bp=self:GetBlueprint()
    local n=bp.MuzzleSalvoSize
    -- Light racks alternate between the two banks. Heavy racks exhaust
    -- an entire bank, with a separate rack counter on each weapon.
    local rack=self.rack or 0
    local cold=self.rack==nil
    self.rack=math.mod(rack+1,16/n)
    local start=math.mod(rack,2)*10+math.floor(rack/2)*n
    self:SetTargetGround(point)
    self.owner:SetBusy(true)
    ForkThread(function()
        if cold then coroutine.yield(1) end
        for i=1,n do
            if self.owner:BeenDestroyed() then return end
            self:SetTargetGround(point)
            local bone=string.format('MissilePort%02d',start+i)
            local shot=self:CreateProjectile(bone)
            if shot then
                shot.instigator=self.owner.escort
                shot.damage=bp.Damage
                shot.radius=bp.DamageRadius
                shot.fx.Light(self.owner,bone,1.5,3)
            end
            coroutine.yield(1)
        end
        coroutine.yield(31+math.floor(10/bp.RateOfFire+.5))
        if not self.owner:BeenDestroyed() then self:ResetTarget() end
    end)
end
local designator=Prototype(special)
function designator:OnCreate()
    self:SetFireTargetLayerCaps('Land|Water|Seabed')
    self:SetEnabled(false)
end
function designator:OnGotTarget()
    if self.pending or not self:CanFire() then return end
    local u=self.owner
    self.pending=true
    ForkThread(function()
        while not u:BeenDestroyed() and u:GetFireState()==1 do coroutine.yield(1) end
        self.pending=false
        if u:BeenDestroyed() or not u.battery or not u.ship or u.ship:BeenDestroyed() then return end
        local point=self:GetCurrentTargetPos()
        if not point or u:GetTacticalSiloAmmoCount()==0 then return end
        u:SetBusy(true)
        u:RemoveTacticalSiloAmmo(1)
        u:NotifyPanel()
        u.ship:GetWeapon(u.battery):Launch(point)
        u:PlaySound(Sound{Bank='Kiln',Cue='Pulse'})
        coroutine.yield(6)
        if not u:BeenDestroyed() then u:SetBusy(false) end
    end)
end

local make={
    MainGun=constructor(gun),OverCharge=constructor(cannon),AutoOverCharge=constructor(cannon),
    DeathWeapon=constructor(reactor),TargetFinder=constructor(designator),
    OrbitalMissileLauncher=constructor(launcher),OrbitalMissileLauncherHeavy=constructor(launcher),
}
function WeaponClass(self,label) return make[label] end
