local Hull=import('/lua/sim/Hull.lua').Hull
Unit=Prototype(Hull)
Plant=Prototype(import('/lua/sim/Facility.lua').Facility)
local pads={xnb0101={12,12.8},xnb1101={6,6.4},xnb1103={6,7.4},xnb1105={6,6.4}}
-- The skirt modifies the height field. The smaller physical footprint
-- determines the lean, sampled after the map has quantized those heights.
local function fitGround(unit,bp)
    local p=unit:GetPosition()
    local width,depth=GetMapSize()
    local f,s=bp.Footprint,bp.Physics
    local function span(center,foot,offset,size,limit)
        local first=center-foot*.5+offset
        return math.max(0,math.floor(first)),math.min(limit-1,math.ceil(first+size))
    end
    local left,right=span(p[1],f.SizeX,s.SkirtOffsetX,s.SkirtSizeX,width)
    local top,bottom=span(p[3],f.SizeZ,s.SkirtOffsetZ,s.SkirtSizeZ,depth)
    if left>=right or top>=bottom then return end
    local a,b=GetTerrainHeight(left,top),GetTerrainHeight(right,top)
    local c,d=GetTerrainHeight(left,bottom),GetTerrainHeight(right,bottom)
    local dx,dz=right-left,bottom-top
    local across,along,cross=(b-a)/dx,(c-a)/dz,(a+d-b-c)/(dx*dz)
    for x=0,dx do
        for z=0,dz do
            FlattenMapRect(left+x,top+z,0,0,a+x*across+z*along+x*z*cross)
        end
    end
    p=unit:GetPosition()
    local function incline(x,z,r)
        local forward=math.atan2(GetTerrainHeight(p[1]+x,p[3]+z)-p[2],r)
        if r<1 then return forward end
        local back=math.atan2(GetTerrainHeight(p[1]-x,p[3]-z)-p[2],r)
        return (forward-back)*.5
    end
    local rx,rz=f.SizeX*.5,f.SizeZ*.5
    local roll,pitch=incline(rx,0,rx),incline(0,-rz,rz)
    if roll~=0 or pitch~=0 then
        unit:SetOrientation(EulerToQuaternion(roll,pitch,0)*unit:GetOrientation(),true)
    end
end
local function foundation(self)
    local bp=self:GetBlueprint()
    if bp.Physics.FlattenSkirt then fitGround(self,bp) end
    local pad=pads[self:GetUnitId()]
    if not pad then return end
    ForkThread(function()
        coroutine.yield(2)
        if self:BeenDestroyed() then return end
        local prefix='Tarmacs/Tar'..pad[1]..'x_nomads_'
        local finish=string.format('%02d_albedo',Random(1,3))
        local angle=Random(0,1)*math.pi
        local function layer(suffix,kind,distance)
            return CreateDecal(self:GetPosition(),angle,prefix..suffix,'',kind,pad[2],pad[2],
                distance,0,self:GetArmy())
        end
        self.paving={layer(finish,'Albedo',170),layer('01_normals','Alpha Normals',85)}
    end)
end
local function stopRepair(unit)
    for _,spark in ipairs(unit.welders or {}) do moho.IEffect.Destroy(spark.jet) end
    unit.welders=nil
end
local function clearVents(unit,threshold)
    for i=table.getn(unit.vents or {}),1,-1 do
        local v=unit.vents[i]
        if threshold>=v.band then
            moho.IEffect.Destroy(v.jet)
            table.remove(unit.vents,i)
        end
    end
end
local function release(self)
    stopRepair(self)
    for _,layer in ipairs(self.paving or {}) do moho.CDecalHandle.Destroy(layer) end
    self.paving=nil
    clearVents(self,1)
    self.vents=nil
    Hull.OnDestroy(self)
end
local function weld(unit,bp)
    if not unit.welders then
        unit.welders={}
        for i=1,2 do
            local jet=CreateAttachedEmitter(unit,-1,unit:GetArmy(),'/effects/emitters/weld_emit.bp')
            moho.IEffect.ScaleEmitter(jet,.35)
            unit.welders[i]={jet=jet,x=0,y=0,z=0,delay=0}
        end
    end
    for _,spark in ipairs(unit.welders) do
        if spark.delay<=0 then
            local x,y,z=(Random()-.5)*bp.SizeX,Random()*bp.SizeY,(Random()-.5)*bp.SizeZ
            moho.IEffect.OffsetEmitter(spark.jet,x-spark.x,y-spark.y,z-spark.z)
            spark.x,spark.y,spark.z=x,y,z
            spark.delay=Random(0,7)
        else
            spark.delay=spark.delay-1
        end
    end
end
-- Only the factory, generator and extractor have passive rapid repair.
-- Further hits reset the current countdown without changing its cadence.
local function repair(unit,bp)
    local cfg=bp.Defense
    if not cfg.RapidRepairBonus then return end
    unit.cooldown=cfg.RapidRepairCooldown
    if unit.counting then return end
    unit.counting=true
    ForkThread(function()
        while unit.cooldown>0 do
            coroutine.yield(11)
            if unit:BeenDestroyed() or unit.dying then return end
            unit.cooldown=unit.cooldown-1
        end
        unit.counting=false
        unit:SetRegenRate(cfg.RegenRate+cfg.RapidRepairBonus)
        while unit.cooldown==0 and unit:GetHealth()<unit:GetMaxHealth() do
            weld(unit,bp)
            coroutine.yield(1)
            if unit:BeenDestroyed() or unit.dying then return end
        end
        stopRepair(unit)
        unit:SetRegenRate(cfg.RegenRate)
    end)
end
function Unit:OnDamage(source,amount,direction,kind)
    if self.dying or kind=='TreeForce' or kind=='TreeFire' then return end
    Hull.OnDamage(self,source,amount,direction,kind)
    if not self.dying and self:GetFractionComplete()==1 then repair(self,self:GetBlueprint()) end
end
-- The engine reports the quarters crossed by damage or recovery.
-- Repaired bands release their own emitters, even between salvos.
function Unit:OnHealthChanged(now,old)
    if now>old then clearVents(self,now) return end
    if old==1 or self.dying then return end
    local bp=self:GetBlueprint()
    local volume=bp.SizeX*bp.SizeY*bp.SizeZ
    local jets=volume>20 and 3 or volume>10 and 2 or 1
    self.vents=self.vents or {}
    for i=1,jets do
        local flash=Random(1,2)==1
        local bone=Random(1,self:GetBoneCount())-1
        local jet=CreateAttachedEmitter(self,bone,self:GetArmy(),'/effects/emitters/vent_emit.bp')
        moho.IEffect.ScaleEmitter(jet,(flash and .6 or .4)*(1+jets))
        table.insert(self.vents,{band=old,jet=jet})
    end
end
Plant.OnDamage=Unit.OnDamage
Plant.OnHealthChanged=Unit.OnHealthChanged
Plant.OnCreate=foundation
Unit.OnCreate=foundation
Plant.OnDestroy=release
Unit.OnDestroy=release
local weapons=import('/lua/sim/Ordnance.lua')
Unit.GetWeaponClass=weapons.WeaponClass
local function animate(unit,clip,loop,moving)
    local id=unit:GetUnitId()
    unit.drive=CreateAnimator(unit,moving)
    moho.AnimationManipulator.PlayAnim(unit.drive,'/units/'..id..'/'..id..'_'..clip..'.sca',loop)
end
Orbiter=Prototype(Hull)
Orbiter.GetWeaponClass=weapons.WeaponClass
function Orbiter:OnStopBeingBuilt()
    self:SetUnSelectable(true)
    self:SetDoNotTarget(true)
    animate(self,'warpentry01',false,false)
    moho.AnimationManipulator.SetRate(self.drive,.1)
    local station=self:GetPosition()
    ForkThread(function()
        coroutine.yield(47)
        if self:BeenDestroyed() then return end
        WaitFor(self.drive)
        if self:BeenDestroyed() then return end
        moho.manipulator_methods.Destroy(self.drive)
        self.drive=nil
        while not self:BeenDestroyed() do
            local p=self:GetPosition()
            local dest=self.escort and self.escort:GetPosition() or station
            if VDist2(dest[1],dest[3],p[1],p[3])>25 then
                IssueClearCommands({self})
                IssueMove({self},dest)
            end
            coroutine.yield(31)
        end
    end)
end

local function launch(unit)
    local p=unit:GetPosition()
    local yaw=unit:GetHeading()
    local x,z=p[1]-15*math.sin(yaw),p[3]-15*math.cos(yaw)
    return CreateUnitHPR('xno0001',unit:GetArmy(),x,GetSurfaceHeight(x,z)+100,z,0,0,0)
end

function Unit:OnMotionHorzEventChange(state)
    if self:GetUnitId()~='xnl0001' then return end
    if state=='Stopped' then
        if self.drive then moho.manipulator_methods.Destroy(self.drive) end
        self.drive=nil
    elseif not self.drive then
        animate(self,'walk',true,true)
    end
end

function Unit:NotifyPanel()
    Sync.Nomad=Sync.Nomad or {}
    Sync.Nomad[self:GetEntityId()]={tier=self.battery or 0,upgrading=self.upgrading or false,
        automatic=self.automatic or false,loading=self.loading or false,
        ammo=self:GetTacticalSiloAmmoCount(),reload=self.reload or false}
end
function Unit:OnAutoModeOn()
    self.reload=true
    self:NotifyPanel()
end
function Unit:OnAutoModeOff()
    self.reload=false
    self:NotifyPanel()
end
function Unit:OnSiloBuildStart()
    if not self.battery then self:StopSiloBuild() return end
    self.loading=true
    self:NotifyPanel()
end
function Unit:OnSiloBuildEnd()
    self.loading=false
    self:NotifyPanel()
end

function Unit:OnStopBeingBuilt(builder)
    Hull.OnStopBeingBuilt(self)
    local id=self:GetUnitId()
    if id=='xnl0001' then
        self:HideBone('Orbital Bombardment',true)
        self:HideBone('Gun2',true)
        self:NotifyPanel()
        self.ship=launch(self)
        if not builder then
            ForkThread(function()
                coroutine.yield(2)
                if self:BeenDestroyed() then return end
                self:GetAIBrain():GiveResource('MASS',650)
                self:GetAIBrain():GiveResource('ENERGY',3900)
            end)
        end
    elseif id=='xnb1103' then
        self:SetConsumptionPerSecondEnergy(2)
        self:SetConsumptionActive(true)
        animate(self,'awork',true,false)
    elseif id=='xnb1105' then
        animate(self,'apermopen',false,false)
    elseif id=='xnb2101' then
        local p=self:GetPosition()
        local width,depth=GetMapSize()
        local x,z=width/2-p[1],depth/2-p[3]
        if x~=0 or z~=0 then
            local half=math.atan2(x,z)*.5
            self:SetOrientation({0,math.sin(half),0,math.cos(half)},true)
        end
        animate(self,'apermopen',false,false)
    end
end
function Unit:OnKilled(source,kind,overkill)
    self:PlaySound(Sound{Bank='Kiln',Cue='Rupture'})
    if self.ship then
        self.dying=true
        if not self.ship:BeenDestroyed() then self.ship:Destroy() end
        self:GetWeapon(4):Detonate()
    end
    Hull.OnKilled(self,source,kind,overkill)
end
