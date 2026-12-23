Vehicle=Prototype(import('/lua/sim/Hull.lua').Hull)
local gun=Prototype(moho.weapon_methods)
local weapon=setmetatable({}, {__call=function(_,owner)
    local w=gun()
    w.owner=owner
    return w
end})
function Vehicle:GetWeaponClass()
    return weapon
end
function gun:OnCreate()
    self:SetFireTargetLayerCaps('Land|Seabed|Water')
    self:SetTargetingPriorities({categories.MOBILE,categories.STRUCTURE,categories.ALLUNITS})
    local w=self:GetBlueprint()
    local function controller(kind,yaw,pitch,point,arc)
        local c=CreateAimController(self,kind,yaw,pitch,point)
        local elev=w.TurretPitch or 0
        moho.AimManipulator.SetFiringArc(c,-arc,arc,w.TurretYawSpeed or 245,
            elev-(w.TurretPitchRange or 70),elev+(w.TurretPitchRange or 80),w.TurretPitchSpeed or 120)
        moho.manipulator_methods.SetPrecedence(c,10)
        return c
    end
    if self.owner:GetUnitId()=='uel0106' then
        self.mount=controller('Torso','Swivel',nil,nil,180)
        self.first=controller('Right','Breech','Breech','Port',15)
        self.other=controller('Left','Breech2','Breech2','Port2',15)
        self:SetFireControl('Right')
    else
        self.mount=controller('Direct','Swivel','Breech','Port',180)
    end
end
local function release(self)
    if self.owner:BeenDestroyed() or self.owner.dying then return end
    local bolt=self:CreateProjectile(self.left and 'Port2' or 'Port')
    if self.other then self.left=not self.left end
    if bolt then
        bolt.damage=self:GetBlueprint().Damage
        self.owner:PlaySound(Sound{Bank='Kiln',Cue='Pulse'})
    end
end
function gun:OnFire()
    local bp=self:GetBlueprint()
    if bp.Label=='Lance' then return release(self) end
    -- Complete the firing task in Lua scheduling order. Other guns and
    -- debris can allocate entities on this same tick.
    ForkThread(release,self)
    local travel=bp.RackRecoilDistance or 0
    if travel<0 then
        local slide=moho.SlideManipulator
        self.recoil=self.recoil or CreateSlider(self.owner,'Breech')
        moho.manipulator_methods.SetPrecedence(self.recoil,11)
        slide.SetGoal(self.recoil,0,0,travel)
        slide.SetSpeed(self.recoil,-1)
        ForkThread(function()
            coroutine.yield(1)
            if not self.owner:BeenDestroyed() then
                slide.SetGoal(self.recoil,0,0,0)
                slide.SetSpeed(self.recoil,-travel*bp.RateOfFire*1.25)
            end
        end)
    end
end

function Vehicle:OnKilled(source,kind,overkill)
    self:PlaySound(Sound{Bank='Kiln',Cue='Rupture'})
    import('/lua/sim/Hull.lua').Hull.OnKilled(self,source,kind,overkill)
end


Ground=Prototype(Vehicle)
function Ground:OnMotionHorzEventChange(now)
    self:Mark(now~='Stopped' and now~='Stopping')
end

local Bolt=import('/lua/sim/Beacon.lua').Bolt
Fragment=Prototype(Bolt)
function Fragment:OnImpact(kind,target)
    DamageArea(self:GetLauncher(),self:GetPosition(),1,self.damage,'Normal',false)
    self:Destroy()
end

-- A descending shell crosses the fuse height inside the physics step.
-- A central projectile retains the flight direction. Four others spread
-- into separate quadrants with independent dispersion on each axis.
local Beacon=Prototype(moho.entity_methods)
Shell=Prototype(Bolt)
function Shell:OnImpact(kind)
    local x,y,z=self:GetVelocity()
    local function send(dx,dz)
        local dart=self:CreateChildProjectile('/signals/fragment_proj.bp')
        if not dart then return end
        dart.damage=self.damage
        dart:SetVelocity(x+dx,y,z+dz)
        dart:SetVelocity(6)
    end
    send(0,0)
    local step=math.pi*.5
    local phase=step*Random()
    local variation=.35*step
    local function offset()
        return Random()*(2*variation)-variation
    end
    for i=0,3 do
        local angle=phase+i*step
        local dx=.5*math.sin(angle+offset())
        local dz=.5*math.cos(angle+offset())
        send(dx,dz)
    end
    local point=self:GetPosition()
    local beacon=Beacon()
    _c_CreateEntity(beacon,{Army=self:GetArmy()})
    Warp(beacon,{point[1],0,point[3]})
    for _,sensor in ipairs({'Vision','Radar'}) do
        beacon:InitIntel(self:GetArmy(),sensor,5)
        beacon:EnableIntel(sensor)
    end
    ForkThread(function()
        coroutine.yield(50)
        if not beacon:BeenDestroyed() then beacon:Destroy() end
    end)
    self:Destroy()
end
