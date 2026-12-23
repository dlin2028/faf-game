-- The sound anchors and physical construction effects participate in lockstep.
local methods = {}
local pavings = {'concrete'}
local entity = {__index = moho.entity_methods}

local function anchor(parent)
    local e = _c_CreateEntity(setmetatable({}, entity), {})
    if parent then e:AttachBoneTo(-1, parent, -1) end
    return e
end

local function marker(site, kind, x, y, z, origin)
    local m = (origin or site):CreateProjectile(kind, x, y, z)
    m:SetCollision(false)
    m:SetMaxHealth(1)
    m:SetHealth(site, 1)
    if kind~=Seam then
        site.drawn=(site.drawn or 0)+1
        site.markers[site.drawn]=m
        if origin then
            local slots=site.layers
            local index=1
            while slots[index] do index=index+1 end
            slots[index]=m
            site.high=math.max(site.high or 0,index)
        end
    end
    return m
end

-- The two tips sweep the outer edge closest to the builder. Use the same
-- world-space top edge on each pass to avoid accumulating rounding errors.
local function scan(site,builder, one, two, dx, dz, width, height, depth)
    local p = site:GetPosition()
    local ceiling = p[2] + height
    local axis=dx==0 and 1 or 3
    local sign = builder:GetPosition()[axis]<p[axis] and -1 or 1
    local x, z = p[1]+.5*width*dx, p[3]+.5*depth*dz
    local tx, tz = width*math.abs(dz), depth*math.abs(dx)
    if GetGameTick()==site.poured then coroutine.yield(8) end
    while site.markers and not site:BeenDestroyed() and not one:BeenDestroyed() do
        local level = ceiling - height * site:GetFractionComplete()
        for _, spark in ipairs(two and {one,two} or {one}) do
            Warp(spark, {x+.5*sign*tx, level, z+.5*sign*tz})
            spark:SetVelocity(-sign*tx*2,0,-sign*tz*2)
            sign = -sign
        end
        if two then sign = -sign end
        coroutine.yield(6)
    end
end

local function assemble(site, builder, width, height, depth)
    -- A defense alert can stop this job before the deferred effects run.
    if builder.underway~=site then return end
    -- A single scaffold carries a pair of welding tips per commander or a
    -- single tip per engineer. A builder can leave before the site finishes.
    local assist=site.markers~=nil
    local p, b = site:GetPosition(), builder:GetPosition()
    local dx, dz = b[1]-p[1], b[3]-p[3]
    -- The face nearest a diagonal approach depends on both dimensions.
    if width*math.abs(dx) > depth*math.abs(dz) then
        dx, dz = dx > 0 and 1 or -1, 0
    else
        dx, dz = 0, dz > 0 and 1 or -1
    end
    if not assist then
        -- Completion follows placement order. Destruction drains the
        -- live layer slots instead. When the engine collects a timed-out
        -- layer its slot becomes available to the next pour.
        site.layers=setmetatable({}, {__mode='v'})
        site.markers=setmetatable({}, {__mode='v'})
        site.poured=GetGameTick()
        marker(site, Plane, 0,0,0)
    end
    local tx, tz = width*math.abs(dz), depth*math.abs(dx)
    if b[1]<p[1] then tx=-tx end
    if b[3]<p[3] then tz=-tz end
    local single=builder:GetBlueprint().BlueprintId==Commanders[1].engineer
    local start=single and 0 or 1
    local left = marker(site, Seam, .5*(width*dx+start*tx),0,.5*(depth*dz+start*tz))
    local right = not single and marker(site, Seam, .5*(width*dx-tx),0,.5*(depth*dz-tz))
    builder.tips=single and {left} or {left,right}
    ForkThread(scan, site, builder, left, right, dx, dz, width, height, depth)
    if assist then return end
    coroutine.yield(1)
    if not site.markers then return end
    local shell = marker(site, Frame, 0,-height,0)
    shell:SetVelocity(0,1.4*height,0)
    coroutine.yield(8)
    if not site.markers then return end
    shell:SetVelocity(0,0,0)
    coroutine.yield(3)
    local last
    while site.markers and not site:BeenDestroyed() do
        local progress=site:GetFractionComplete()
        if progress>(last or 0) and (last or builder.underway==site or site.stopped==GetGameTick()) then
            local offset = height * (1 - progress)
            marker(site, Plane, 0,offset,0, shell)
            last=progress
        end
        coroutine.yield(12)
    end
end

local function base(site, builder)
    -- The foundation belongs to the site even if a defense order
    -- cancels the beam on the same tick construction begins.
    local joined=site.began
    site.began = joined or GetGameTick()
    if builder.underway==site then
        builder.beam = anchor()
        Warp(builder.beam, site:GetPosition())
    end
    if joined then return end
    coroutine.yield(1)
    local glow = site:CreateProjectile(Foundation)
    glow:SetOrientation(site:GetOrientation(), true)
    glow:SetCollision(false)
    glow:SetMaxHealth(1)
    glow:SetHealth(site, 1)
    site.glow = glow
    if site:GetBlueprint().BlueprintId==Commanders[2].guard then
        local lift=CreateSlider(site,'mount')
        lift:SetGoal(0,-1.1,0):SetSpeed(-1)
        site.lift=lift
        coroutine.yield(2)
        if not site:BeenDestroyed() then lift:SetGoal(0,0,0):SetSpeed(.05) end
    end
end

-- The foundation checks progress at a shorter interval for the pump
-- and air factory. Keep the interval aligned to the first construction tick.
local function fade(glow, elapsed, interval)
    if interval==8 then
        coroutine.yield(8-math.mod(elapsed+1,4))
    else
        coroutine.yield(3+interval-math.mod(elapsed,interval))
    end
    if not glow:BeenDestroyed() then glow:Destroy() end
end

function methods:CheckBuildRestriction(bp)
    return bp and bp.BlueprintId and self:CanBuild(bp.BlueprintId)
end

function methods:OnCreate()
    local spec = self:GetBlueprint().Physics
    if spec.FlattenSkirt then
        local pos = self:GetPosition()
        local left = math.floor(pos[1] - spec.SkirtSizeX / 2)
        local top = math.floor(pos[3] - spec.SkirtSizeZ / 2)
        local right = math.ceil(pos[1] + spec.SkirtSizeX / 2)
        local bottom = math.ceil(pos[3] + spec.SkirtSizeZ / 2)
        FlattenMapRect(left, top, right-left, bottom-top, pos[2])
    end
end

local foundry = import('/lua/sim/foundry.lua')

local foundations = {
    uab3101=true, uab2101=true, uab2104=true, uab1101=true, uab1103=true, uab0101=true, uab0102=true,
}
local extents = {
    ueb3101={1.1,2.75,1.1},
    ueb2101={1.1,1.15,1.1}, ueb2104={1.1,1.15,1.1},
    ueb1101={1,.75,1}, ueb1103={1.25,1.25,1.25},
    ueb0101={5,4.5,5.45}, ueb0102={5.5,4.5,5.5},
}

function methods:PriceBuild(site)
    local plan=site:GetBlueprint().Economy
    local duration=plan.BuildTime/self:GetBuildRate()
    self:SetConsumptionPerSecondMass(plan.BuildCostMass/duration*(1-(self.mines or 0)/40))
    self:SetConsumptionPerSecondEnergy(plan.BuildCostEnergy/duration*(1-(self.feeds or 0)/64))
end

-- Four target points in local rig units. Rounding the deployed panel
-- offsets can change a tank shot by one single-precision step.
local spread={
    {0,-.424675,.4246763}, {0,-.431078,-.43655555},
    {-.43418638,-.250709,0},{.4395971,-.253830,0},
}
local function deployPanels(self)
    if self.panels or self:GetBlueprint().BlueprintId~='ual0105' then return end
    -- The four panels are live target sockets. Ease them outward over
    -- nine ticks, stopping if the arm folds or a new job takes over.
    local panels={}
    self.panels=panels
    for k in ipairs(spread) do panels[k]=CreateSlider(self,'Panel_0'..k) end
    ForkThread(function()
        for n=1,9 do
            if self:BeenDestroyed() or self.panels~=panels then return end
            local t=math.min(1,n*.12)
            local amount=t*t*(3-2*t)
            for k,v in ipairs(spread) do
                panels[k]:SetGoal(v[1]*amount,v[2]*amount,v[3]*amount):SetSpeed(-1)
            end
            coroutine.yield(2)
        end
    end)
end

function methods:OnStartBuild(site)
    deployPanels(self)
    self.underway=site
    self.activeSite=self.towerPlan==site:GetBlueprint().BlueprintId and self.forwardSite or nil
    self.forwardSite=nil
    self:PriceBuild(site)
    self:SetConsumptionActive(true)
    if site:GetBlueprint().Physics.FlattenSkirt and not site.pad then
        local surface = pavings[Random(1, table.getn(pavings))]
        site.pad = {pattern=surface, turn=Random(1,4)}
    end
    self.sound = anchor(self)
    local id = site:GetBlueprint().BlueprintId
    if EntityCategoryContains(categories.FACTORY,self) then
        foundry.Dock(site,self)
    elseif foundations[id] then
        ForkThread(base, site, self)
    elseif extents[id] then
        self.project = site
        ForkThread(assemble, site, self, unpack(extents[id]))
    end
end

function methods:OnPrepareArmToBuild()
    deployPanels(self)
    if self:GetBlueprint().Defense.ArmorType=='Pilot' and self:GetWeaponCount()>0 then
        local gun=self:GetWeapon(1)
        -- Switching to the arm interrupts the firing cycle, even when the
        -- native weapon retains a valid target throughout construction.
        gun.interrupted=gun:WeaponHasTarget()
        gun:SetEnabled(false)
        gun.aim:SetEnabled(false)
        moho.manipulator_methods.SetPrecedence(self.arm,20)
        self.arm:SetHeadingPitch(gun.aim:GetHeadingPitch())
    end
    if not self.arm then return end
    if self:GetBlueprint().BlueprintId==Commanders[1].engineer then
        ForkThread(function()
            local delay=4
            if self.stowed then delay=math.max(0,math.min(delay,GetGameTick()-self.stowed)) end
            -- A new target can interrupt centering. Keep the arm
            -- engaged and resume slewing from its current heading.
            if self.stowed and GetGameTick()<self.stowed then
                self.stowed=nil
                return
            end
            coroutine.yield(delay+1)
            if not self:BeenDestroyed() then moho.manipulator_methods.Enable(self.arm) end
        end)
    else
        moho.manipulator_methods.Enable(self.arm)
    end
end

local function restoreWeapon(self)
    if self:GetBlueprint().Defense.ArmorType=='Pilot' and self:GetWeaponCount()>0 then
        local gun=self:GetWeapon(1)
        moho.manipulator_methods.SetPrecedence(self.arm,0)
        gun:SetEnabled(true)
        gun.aim:SetEnabled(true)
        gun.aim:SetHeadingPitch(self.arm:GetHeadingPitch())
    end
end

-- An interrupted factory resets its rally point after nine ticks, including
-- when the commander resumes the same structure as a repair in the meantime.
function methods:OnStopBuild(target)
    if self.panels then
        for _,panel in ipairs(self.panels) do moho.manipulator_methods.Destroy(panel) end
        self.panels=nil
    end
    if target then
        target.stopped=GetGameTick()
        if target:GetFractionComplete()>=1 then self.activeSite=nil end
    end
    self.underway=nil
    if target and target:GetFractionComplete()<1 and EntityCategoryContains(categories.FACTORY,target) and not ScenarioInfo.ArmySetup[self:GetAIBrain().Name].Human then
        ForkThread(function()
            coroutine.yield(10)
            if not target:BeenDestroyed() then
                IssueClearFactoryCommands({target})
                IssueFactoryRallyPoint({target},target:GetPosition())
            end
        end)
    end
    restoreWeapon(self)
    -- Give the arm a pose update to clear its on-target flag. Otherwise
    -- the next build starts before the turret turns toward the new site.
    if self:GetBlueprint().BlueprintId==Commanders[1].engineer then
        -- Center at nine degrees per tick. If the next job arrives
        -- before the four-tick fold finishes, only unfold partway.
        local heading,pitch=self.arm:GetHeadingPitch()
        self.stowed=GetGameTick()+1+math.ceil(math.max(math.abs(heading),math.abs(pitch))/(math.pi/20))
        ForkThread(function()
            local finish=self.stowed
            if not finish then return end
            coroutine.yield(finish-GetGameTick()+1)
            if not self:BeenDestroyed() and self.stowed==finish then
                moho.manipulator_methods.Disable(self.arm)
                self.arm:SetHeadingPitch(0,0)
            end
        end)
    elseif self.arm then
        moho.manipulator_methods.Disable(self.arm)
    end
    local site = self.project
    if self.tips then
        for _,t in ipairs(self.tips) do t:Destroy() end
        self.tips=nil
        self.project = nil
    end
    if self.beam then
        self.beam:Destroy()
        self.beam = nil
    end
    if self.sound then
        self.sound:Destroy()
        self.sound = nil
    end
    if site and site.markers and site:GetFractionComplete()>=1 then
        local active = site.markers
        site.markers = nil
        -- Retire the remaining scaffold after the builders finish this tick.
        ForkThread(function()
            -- The pour plane expires on its own after six seconds.
            local first=GetGameTick()-site.poured>=60 and 2 or 1
            for i=first,site.drawn do
                local m=active[i]
                if m and not m:BeenDestroyed() then m:Destroy() end
            end
        end)
    end
    self:SetConsumptionPerSecondEnergy(0)
    self:SetConsumptionPerSecondMass(0)
    self:SetConsumptionActive(false)
    if self.product and not self.product:BeenDestroyed() then
        local unit=self.product
        self.product=nil
        local move=foundry.Launch(unit,self)
        ForkThread(function()
            if self:BeenDestroyed() or unit:BeenDestroyed() then return end
            self:SetBusy(true)
            self:SetBlockCommandQueue(true)
            -- Keep the vehicle attached during the five-tick descent.
            -- It can start down the ramp only once the deck catches it.
            if self:GetBlueprint().BlueprintId==Commanders[1].air then
                local lift=CreateAnimator(self)
                lift:PlayAnim('/lua/lift.sca',false)
                coroutine.yield(6)
                if self:BeenDestroyed() or unit:BeenDestroyed() then return end
                moho.manipulator_methods.Destroy(lift)
            end
            foundry.Release(unit)
            self:DetachAll('Rail')
            -- The yard checks the exit lane once every four ticks.
            while not IsCommandDone(move) do
                coroutine.yield(5)
                if self:BeenDestroyed() then return end
            end
            self:SetBusy(false)
            self:SetBlockCommandQueue(false)
        end)
    end
    -- The workshop site is reserved when both orders are issued.
    -- A failed tower build retries the same site without advancing.
    if self.afterTower and target and target:GetFractionComplete()>=1 and
       self.towerPlan==target:GetBlueprint().BlueprintId then
        self.forwardSite=self.afterTower
        self.afterTower=nil
        self.towerPlan=Commanders[ScenarioInfo.ArmySetup[self:GetAIBrain().Name].Faction].land
        ForkThread(self.contest,self,true)
    end
    -- A defense order can interrupt a commander. Its platoon owns the
    -- retry until this site completes or the next plan is selected.
    if self.advance and (not self.projects or (target and target:GetFractionComplete()>=1)) then
        ForkThread(self.advance,self)
    end
end

function methods:OnStopBeingBuilt()
    if EntityCategoryContains(categories.COMMAND,self) then
        self:SetCapturable(false)
        self:SetReclaimable(false)
    end
    local bp=self:GetBlueprint()
    local economy=bp.Economy
    local spec=Commanders[ScenarioInfo.ArmySetup[self:GetAIBrain().Name].Faction]
    local factory=EntityCategoryContains(categories.FACTORY,self)
    if self.glow then
        local phase=GetGameTick()-self.began
        local short=bp.BlueprintId==spec.extractor or bp.BlueprintId==spec.air
        ForkThread(fade,self.glow,phase,short and 4 or 8)
    end
    if bp.Physics.FlattenSkirt then
        local sight=bp.Intel.VisionRadius or 0
        if sight>0 then
            self:InitIntel(self:GetArmy(),'Vision',sight)
            self:EnableIntel('Vision')
        end
        if factory then
            self:SetProductionActive(true)
            foundry.Commission(self)
        elseif bp.BlueprintId==spec.radar then
            self:InitIntel(self:GetArmy(),'Radar',bp.Intel.RadarRadius)
            self:EnableIntel('Radar')
            ForkThread(foundry.PowerSensor,self)
        else
            self.loop = anchor(self)
            if bp.BlueprintId==spec.generator or bp.BlueprintId==spec.extractor then ForkThread(foundry.Feed,self) end
        end
    elseif bp.BlueprintId==spec.flak or bp.BlueprintId==spec.guard then
        self:InitIntel(self:GetArmy(),'Vision',bp.Intel.VisionRadius)
        self:EnableIntel('Vision')
    elseif bp.BlueprintId==spec.engineer or bp.BlueprintId==spec.scout or bp.BlueprintId==spec.tank or EntityCategoryContains(categories.BOT+categories.INDIRECTFIRE,self) then
        self:SetProductionActive(true)
        if bp.BlueprintId==Commanders[1].engineer then
            self.arm=CreateBuilderArmController(self,'Turret','Turret_Barrel',0)
            self.arm:SetAimingArc(-180,180,360,-90,90,360)
            moho.manipulator_methods.Disable(self.arm)
        end
        self:InitIntel(self:GetArmy(),'Vision',bp.Intel.VisionRadius)
        self:EnableIntel('Vision')
        if bp.BlueprintId==spec.scout then
            self:InitIntel(self:GetArmy(),'Radar',bp.Intel.RadarRadius)
            self:EnableIntel('Radar')
        end
        if self.welder then
            self.welder:Destroy()
            self.welder=nil
        end
    end
    if economy.ProductionPerSecondMass and economy.MaintenanceConsumptionPerSecondEnergy then
        self:SetProductionPerSecondMass(economy.ProductionPerSecondMass)
        self:SetConsumptionPerSecondEnergy(economy.MaintenanceConsumptionPerSecondEnergy)
        self:SetConsumptionActive(true)
        self:SetProductionActive(true)
    end
    if economy.ProductionPerSecondEnergy then
        self:SetProductionPerSecondEnergy(economy.ProductionPerSecondEnergy)
        self:SetProductionActive(true)
    end
end

Unit = {
    __index = function(self, name)
        return methods[name] or moho.unit_methods[name] or moho.entity_methods[name]
    end,
}

function methods:GetWeaponClass(label)
    return import('/lua/sim/weapon.lua').Weapon
end

function methods:OnCollisionCheck(other)
    if self:GetArmy()~=other:GetArmy() then return true end
    -- Debris and the UEF commander bolt can hit their own army.
    -- This includes unfinished factories between the gun and its target.
    local id=other:GetBlueprint().BlueprintId
    return id==Shard or id=='/projectiles/laserbotterran01/laserbotterran01_proj.bp'
end

function methods:OnDamage(instigator, amount, direction, kind)
    local remaining=self:GetHealth()-amount
    self:AdjustHealth(instigator, -amount)
    if self:GetHealth() <= 0 then
        self:Kill(instigator,kind,math.max(0,-remaining)/self:GetMaxHealth())
    end
end

-- Damage overlays are picked on downward crossings of the three hull bands.
-- Small chassis expose one damage group. The number of possible
-- attachment points includes emitters omitted by the headless rigs.
local damagePoints={uel0101=6,uab1101=2,ueb1101=8,uel0105=13,ual0105=11,ueb2101=4,uab2101=4}
local vents={uab1101=4,uel0001=3,uab2101=1,uab0101=8,uab0102=5}
-- A funding change can take a factory under construction below a
-- health threshold. Both the sockets and the number of plumes matter.
local exhaust={'smoke','flame','embers','soot'}
local structureEffects={
    ueb1103={points=12,count=2}, uab1103={points=11,count=2},
    ueb0101={points=22,count=4},
    ueb0102={points=32,count=2},
    uab0101={points=22,count=4,plumes=exhaust},
    uab0102={points=24,count=2,plumes=exhaust},
}
local plumes = {
    [0.75] = {'smoke'}, [0.50] = {'smoke','flame','embers'}, [0.25] = {'flame','embers'},
}
function methods:OnHealthChanged(now, before)
    local bp = self:GetBlueprint()
    local structure=structureEffects[bp.BlueprintId]
    local points=damagePoints[bp.BlueprintId]
    local vehicle=points or EntityCategoryContains(categories.SCOUT+categories.DIRECTFIRE+categories.INDIRECTFIRE,self)
    if bp.Defense.ArmorType != 'Pilot' and not structure and not vehicle then return end
    self.scars = self.scars or {}
    if now > before then self.scars[now] = nil return end
    if not plumes[before] then return end
    local layer = {}
    self.scars[before] = layer
    local variants = (structure and structure.plumes) or (bp.BlueprintId=='uab2101' and plumes[.50]) or plumes[before]
    if bp.BlueprintId=='uab1101' and before==.5 then variants=exhaust end
    if bp.BlueprintId=='uab1101' and before==.25 then variants=plumes[.50] end
    local count = structure and structure.count or (vehicle and 1 or 2)
    -- The lowest band on an Aeon land yard emits three plumes per
    -- damaged socket. Each vent choice advances the simulation RNG.
    if bp.BlueprintId=='uab0101' then
        if before==.75 then variants=plumes[.75] end
        if before==.25 then variants=plumes[.50] end
    end
    local sockets = structure and structure.points or points or self:GetBoneCount()
    for n=1,count do
        local group = Random(1,2) == 1 and variants or {'sparks'}
        local joint = Random(1,sockets) - 1
        for _,effect in ipairs(group) do
            local options=vents[bp.BlueprintId]
            local vent=options and Random(1,options) or nil
            table.insert(layer, {kind=effect, bone=joint, vent=vent})
        end
    end
end

function methods:CheckCanBeKilled() return true end
local function ignition(source, key)
    local shell = key == Halo and source:CreateProjectile(key) or source:CreateProjectile(key,0,0,0)
    shell:SetMaxHealth(1)
    shell:SetHealth(source,1)
    return shell
end

local function release(self, pulse)
    if self:GetBlueprint().BlueprintId == 'ual0001' then
        -- First flare of the reactor cloud. Its spread and lifetime are
        -- chosen before the distortion front and either damage ring.
        pulse.flare = {
            driftX=math.sin((Random() - .5) * .4),
            driftZ=math.cos((Random() - .5) * .4),
            lifetime=.05 + .1 * Random(),
        }
        ignition(pulse, Halo)
    end
    -- Both damage rings originate at the projectile. The smaller
    -- Aeon shock wave originates one unit above the local surface.
    local center=pulse:GetPosition()
    DamageArea(self, center, 30, 45000, 'Deathnuke', true, true)
    DamageArea(self, center, 40, 5000, 'Deathnuke', true, true)
    if self:GetBlueprint().BlueprintId=='ual0001' then
        local x,z=center[1],center[3]
        DamageArea(pulse,{x,GetSurfaceHeight(x,z)+1,z},5,1,'Force',true)
    end
end

local salvage=import('/lua/sim/salvage.lua')

function methods:OnDecayed()
    self:Destroy()
end

function methods:OnDestroy()
    -- A builder reclaimed at work can disappear without OnStopBuild.
    if self.railLight and not self.railLight:BeenDestroyed() then self.railLight:Destroy() end
    if self.product and not self.product:BeenDestroyed() and self.product:GetFractionComplete()<1 then
        self.product:Destroy()
    end
    if self.welder then self.welder:Destroy() end
    if self.branches then foundry.Disconnect(self) end
    if self.captureSound then self.captureSound:Destroy() end
    if self.reclaimFirst and self.reclaimSound then
        self.reclaimSound:Destroy()
        self.reclaimSound=nil
    end
    if self.motor then self.motor:Destroy() end
    if self.loop then self.loop:Destroy() end
    -- A dead engineer skips the normal build stop. Its attached
    -- sound expires before its welding tips in this teardown path.
    if self.sound then self.sound:Destroy() end
    if self.tips then
        for _,tip in ipairs(self.tips) do
            if not tip:BeenDestroyed() then tip:Destroy() end
        end
    end
    -- Disconnect the physical nodes in branch order. A generator may
    -- already have removed its end of a link.
    if self.grid then
        for _,node in ipairs(self.grid) do
            if not node:BeenDestroyed() then node:Destroy() end
        end
        self.grid=nil
    end
    if self.beam then self.beam:Destroy() end
    if self.reclaimSound then self.reclaimSound:Destroy() end
    if self.reclaimPoint then
        self.reclaimPoint:Destroy()
        self.reclaimPoint=nil
    end
    if self.markers then
        local shell=self.markers[2]
        if shell and not shell:BeenDestroyed() then shell:Destroy() end
        for k=1,self.high or 0 do
            local m=self.layers[k]
            if m and not m:BeenDestroyed() then m:Destroy() end
        end
        self.markers=nil
    end
    if self.glow and not self.glow:BeenDestroyed() then self.glow:Destroy() end
end

-- Only the surviving attacker receives credit. A replacement unit can
-- reuse the same entity ID but starts with its own count.
local function credit(killer,loss)
    if not killer or killer:BeenDestroyed() or killer:GetHealth()<=0 then return end
    if not IsEnemy(killer:GetArmy(),loss:GetArmy()) then return end
    local bp=killer:GetBlueprint()
    local step
    if EntityCategoryContains(categories.SCOUT,killer) then step=2
    elseif EntityCategoryContains(categories.MOBILE*categories.DIRECTFIRE,killer) then step=3
    else return end
    killer.kills=(killer.kills or 0)+1
    if killer.kills>5*step or math.mod(killer.kills,step)~=0 then return end
    local rank=killer.kills/step
    killer.rank=rank
    -- Removing the previous bonus clamps health to the original hull.
    -- Read back the new cap before subtracting. Rounding the bonus on
    -- its own changes the last bit of a 29 HP scout's first promotion.
    local hull=bp.Defense.MaxHealth
    if rank>1 then killer:SetMaxHealth(hull) end
    killer:SetMaxHealth(hull*(1+rank*.1))
    killer:AdjustHealth(killer,killer:GetMaxHealth()-hull)
    killer:SetRegenRate(rank)
end

function methods:OnKilled(instigator,kind,excess)
    -- A mobile loss leaves a decaying warning at the victim, scaled to the
    -- current surface threat in the attacker's sector.
    local brain=self:GetAIBrain()
    if instigator and not instigator:BeenDestroyed() and EntityCategoryContains(categories.MOBILE,self) and not ScenarioInfo.ArmySetup[brain.Name].Human then
        local level=brain:GetThreatAtPosition(instigator:GetPosition(),0,true,'AntiSurface')
        brain:AssignThreatAtPosition(self:GetPosition(),level*.5,level>0 and .1 or .01,'AntiSurface')
    end
    -- Remove adjacency on the killing blow, before delayed wreckage.
    if self.branches then foundry.Disconnect(self) end
    if self.sound then
        self.sound:Destroy()
        self.sound=nil
    end
    credit(instigator,self)
    self:DisableIntel('Omni')
    if EntityCategoryContains(categories.SCOUT,self) then self:DisableIntel('Radar') end
    -- Damage wakes the cleanup thread on the following tick. Ignore
    -- a glow that has already been removed with the building.
    if self.glow and self:GetFractionComplete()<1 then
        ForkThread(fade,self.glow,GetGameTick()+1-self.began,8)
    end
    local bp = self:GetBlueprint()
    if bp.Defense.ArmorType == 'Pilot' then
        local pulse = ignition(self, bp.BlueprintId == 'ual0001' and Shock or Core)
        ForkThread(release, self, pulse)
    end
    -- A captured structure is a fresh unit without the foundation that
    -- its builder selected. Only then is a new surface chosen on death.
    if bp.Physics.FlattenSkirt and not self.pad and (excess or 0)<1 then
        self.pad={pattern=pavings[Random(1,table.getn(pavings))],turn=Random(1,4)}
    end
    ForkThread(salvage.BreakUp,self,bp,excess or 0)
end

function methods:OnMotionHorzEventChange(now,old)
    if self:GetHealth()<=0 then return end
    local id=self:GetBlueprint().BlueprintId
    local clip=self:GetBlueprint().Display.AnimationWalk
    if clip then
        if now=='Stopped' then
            if self.stride then
                moho.manipulator_methods.Destroy(self.stride)
                self.stride=nil
            end
        elseif not self.stride then
            self.stride=CreateAnimator(self,true)
            self.stride:PlayAnim(clip,true)
            assert(self.stride:GetAnimationDuration()>0)
        end
    end
    -- A moving Aeon shoulder sweeps more slowly than the resting rig.
    -- Both rates affect the first tick the native arm reports on target.
    if id=='ual0001' and self.arm and not clip then
        self.arm:SetAimingArc(-180,180,now=='Stopped' and 360 or 345,-90,90,360)
    end
    if not EntityCategoryContains(categories.MOBILE-categories.COMMAND,self) then return end
    local moving=now=='TopSpeed' or now=='Cruise'
    if moving and not self.motor then
        self.motor=anchor(self)
    elseif not moving and self.motor then
        self.motor:Destroy()
        self.motor=nil
    end
end

-- The engine calls both stop and failure on an interrupted mobile build.
-- The unspent part of the previous economy grant is returned by each callback.
function methods:OnFailedToBuild()
    -- Canceling an unfinished repair can bypass OnStopBuild entirely.
    if self.arm and EntityCategoryContains(categories.COMMAND,self) then
        moho.manipulator_methods.Disable(self.arm)
    end
    restoreWeapon(self)
    -- A blocked hangar can fail before the builder reaches its site.
    local plan=self.projects
    if plan and plan.spec and plan.placing and not self.underway and not self.interrupting and
       not self.activeSite and plan.placing.id==plan.spec.air then
        table.insert(plan.list,1,plan.placing)
        ForkThread(self.advance,self)
    end
    if self.activeSite then
        self.forwardSite=self.activeSite
        self.activeSite=nil
    end
    if self.forwardSite and self.contest then
        ForkThread(self.contest,self)
    elseif self.forwardSite and self.advance then
        ForkThread(foundry.Assist,self,self.forwardSite)
    end
    self:SetConsumptionPerSecondEnergy(0)
    self:SetConsumptionPerSecondMass(0)
    self:SetConsumptionActive(false)
end

-- Capture spends the energy cost, with no mass payment. Reclaim
-- yields both resources and is limited by the slower of the two rates.
function methods:GetCaptureCosts(target)
    local costs=target:GetBlueprint().Economy
    return costs.BuildTime/(2*self:GetBuildRate()),costs.BuildCostEnergy,0
end

-- The UEF capture pose settles four ticks after contact. A small
-- depth shift on the turret changes the native aim point on the rig.
function methods:OnStartCapture()
    if self:GetBlueprint().BlueprintId=='uel0105' and not self.capturePose then
        self.capturePose=CreateSlider(self,'Turret')
        ForkThread(function()
            coroutine.yield(5)
            if not self:BeenDestroyed() then self.capturePose:SetGoal(0,0,-.000000119):SetSpeed(-1) end
        end)
    end
    if self.captureSound then return end
    self.captureSound=anchor(self)
end

-- Clearing the engineer queue after a capture can itself end a reclaim
-- on the same tick. Resurvey just once for the two callbacks.
local function rescan(unit)
    if unit.contest and unit.cleared~=GetGameTick() then
        unit.cleared=GetGameTick()
        ForkThread(unit.contest,unit,true)
    end
end

function methods:OnStopCapture()
    rescan(self)
    restoreWeapon(self)
    if self.captureSound then
        self.captureSound:Destroy()
        self.captureSound=nil
    end
end

function methods:GetReclaimCosts(target)
    if target.salvage then
        local seconds=(target.salvage/self:GetBuildRate())*target.remaining/10
        return seconds,0,target.salvage
    end
    local costs=target:GetBlueprint().Economy
    local energy,mass=costs.BuildCostEnergy or 0,costs.BuildCostMass or 0
    return math.max(energy/10,mass/2)/self:GetBuildRate(),energy,mass
end

function methods:OnStartReclaim(target)
    self.scrapping=target
    deployPanels(self)
    self.reclaimSound=anchor(self)
    -- The ground marker stays at the contact point as the target moves.
    local p=target:GetPosition()
    ForkThread(function()
        if self:BeenDestroyed() or not self.reclaimSound then return end
        local mark=anchor()
        Warp(mark,{p[1],GetTerrainHeight(p[1],p[3]),p[3]})
        self.reclaimPoint=mark
    end)
end

function methods:OnStopReclaim()
    local target=self.scrapping
    -- A motor still active on release outlives later reclaim sounds.
    -- The order of destruction affects the final tick of both anchors.
    if self.motor then self.reclaimFirst=true end
    self.scrapping=nil
    local pending=self.projects
    -- Reaching the end of a reclaim and receiving a defense order can
    -- happen in the same beat. Only one of them owns the next build.
    if pending and not self.interrupting and target and target:BeenDestroyed() and not self.resuming then
        self.resuming=true
        ForkThread(function()
            self.resuming=nil
            if not self:BeenDestroyed() and self.projects==pending then self.advance(self) end
        end)
    end
    rescan(self)
    if self.arm and EntityCategoryContains(categories.COMMAND,self) then
        moho.manipulator_methods.Disable(self.arm)
    end
    restoreWeapon(self)
    if self.reclaimPoint then
        self.reclaimPoint:Destroy()
        self.reclaimPoint=nil
    end
    if self.reclaimSound then
        self.reclaimSound:Destroy()
        self.reclaimSound=nil
    end
end

function methods:OnReclaimed()
    self:Destroy()
end

function methods:CreateWreckageProp(excess)
    return salvage.Wreck(self,self:GetBlueprint(),excess or 0)
end

-- Stop the welder before ownership changes. Destruction runs at the
-- end of the tick, after the next pass of the construction threads.
function methods:OnCaptured(builder)
    if self.product then self.product.aborted=true end
    -- TransferUnit copies current health into a fresh unit. Restore
    -- the promoted cap, regeneration and progress toward the next rank.
    local kills,rank,limit=self.kills,self.rank,self:GetMaxHealth()
    local successor=ChangeUnitArmy(self,builder:GetArmy())
    if successor then
        successor.kills,successor.rank=kills,rank
        if rank then
            successor:SetMaxHealth(limit)
            successor:SetRegenRate(rank)
        end
    end
end
