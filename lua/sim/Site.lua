local Hull = import('/lua/sim/Hull.lua').Hull
local spec = import('/lua/Sites.lua').Sites
local salvage = import('/lua/sim/SalvageSites.lua')
local Indicator = Prototype(moho.entity_methods)
Site = Prototype(Hull)

function Site:OnAdjacentTo(other)
    local cfg=spec[self:GetUnitId()]
    if cfg.role=='radar' and cfg.skirt then
        import('/lua/sim/Grid.lua').Connect(self,other,cfg.load)
    end
end

function Site:OnNotAdjacentTo(other)
    if self.links then
        import('/lua/sim/Grid.lua').Disconnect(self,other,spec[self:GetUnitId()].load)
    end
end

local Guard=Prototype(moho.weapon_methods)
local battery=setmetatable({}, {__call=function(_,owner)
    local gun=Guard()
    gun.owner=owner
    return gun
end})
function Site:GetWeaponClass()
    return battery
end
local function charge(gun)
    local role=spec[gun.owner:GetUnitId()].role
    if role~='artillery' then return end
    gun:SetEnabled(false)
    ForkThread(function()
        if gun.owner:BeenDestroyed() then return end
        local event=CreateEconomyEvent(gun.owner,1000,0,10)
        while not gun.owner:BeenDestroyed() and not EconomyEventIsDone(event) do coroutine.yield(1) end
        RemoveEconomyEvent(gun.owner,event)
        if not gun.owner:BeenDestroyed() then gun:SetEnabled(true) end
    end)
end
function Guard:OnCreate()
    self:SetFireTargetLayerCaps(self:GetBlueprint().FireTargetLayerCapsTable.Land)
    self:SetTargetingPriorities({categories.ALLUNITS})
    charge(self)
end
function Guard:OnFire()
    local shot=self:CreateProjectile(-1)
    if shot then shot.damage=self:GetBlueprint().Damage end
    charge(self)
end

function Foundation(unit,margin)
    local p=unit:GetPosition()
    local x,z=math.floor(p[1])-margin,math.floor(p[3])-margin
    FlattenMapRect(x,z,math.ceil(p[1])+margin-x,math.ceil(p[3])+margin-z,p[2])
end

function Site:OnStopBeingBuilt()
    Hull.OnStopBeingBuilt(self)
    local cfg = spec[self:GetUnitId()]
    if cfg.pad then Foundation(self,cfg.pad) end
    if cfg.role=='dock' or cfg.role=='factory' or self:GetUnitId()=='uab0304' then
        local d=cfg.role=='dock' and 10 or 5
        local p,q=self:GetPosition(),self:GetOrientation()
        IssueFactoryRallyPoint({self},{p[1]+2*d*(q[1]*q[3]+q[4]*q[2]),
            p[2]+2*d*(q[2]*q[3]-q[4]*q[1]),p[3]+d*(1-2*(q[1]*q[1]+q[2]*q[2]))})
    end
    if cfg.role=='interceptor' then self:SetAutoMode(true) end
    if cfg.field then import('/lua/sim/Field.lua').Install(self,cfg.field) end
    if cfg.load then
        if not self.links then self:SetConsumptionPerSecondEnergy(cfg.load) end
        self:SetConsumptionActive(true)
    end
    if cfg.income then
        self:SetConsumptionPerSecondEnergy(150*cfg.income)
        self:SetConsumptionActive(true)
    end
    if self:GetUnitId()=='urb2301' then
        self.sights={}
        -- The three indicators track the emitter assembly.
        for _,off in ipairs({
            {-0.0002070449,1.2433502816,0.4897736285},
            {0.0744694662,1.1075711676,0.489773577},
            {-0.074459982,1.1075712822,0.489773577},
        }) do
            local sight=Indicator()
            _c_CreateEntity(sight,{Owner=self})
            sight:AttachTo(self,0)
            sight:SetParentOffset(off)
            table.insert(self.sights,sight)
        end
    end
    if cfg.role=='hub' then
        self.marker=Indicator()
        _c_CreateEntity(self.marker,{Owner=self})
        if self:GetUnitId()=='urc1401' then self.marker:AttachTo(self,'Antenna') end
    elseif cfg.role=='station' or cfg.role=='supply' then
        self:Mark(true)
    end
end

local function detach(self)
    if self.MyShield then import('/lua/sim/Field.lua').Remove(self) end
    for _,sight in ipairs(self.sights or {}) do
        if not sight:BeenDestroyed() then sight:Destroy() end
    end
end

function Site:OnDestroy()
    detach(self)
    Hull.OnDestroy(self)
end

function Site:OnKilled(source,kind,overkill)
    detach(self)
    Hull.OnKilled(self,source,kind,overkill)
end

local function point()
    return {Random(),Random(),Random()}
end

local function retire(unit, cfg)
    if cfg.removed then return salvage.Release(unit) end
    local p=unit:GetPosition()
    local metal=CreatePropHPR('/salvage/hull_prop.bp',p[1],p[2],p[3],0,0,0)
    metal:SetOrientation(unit:GetOrientation(),true)
    local height=cfg.role=='dock' and -1 or cfg.dy or 0
    metal:SetCollisionShape('Box',0,height,cfg.dz or 0,cfg.x/2,cfg.y/2,cfg.z/2)
    metal:SetMaxHealth(cfg.hp)
    metal:SetHealth(nil,cfg.scrapHP or 0.9*cfg.hp)
    metal.MaxMassReclaim=0.9*cfg.mass
    metal.hotspots={point()}
    if cfg.large then
        metal.fracture=Random()
        for i=2,13 do metal.hotspots[i]=point() end
    elseif cfg.x>=1.75 or cfg.role=='dock' then
        metal.hotspots[2]=point()
    end
    if unit.parts then return salvage.Release(unit) end
    unit:Mark(false)
    unit:Destroy()
end

function Place(army, groups)
    local scrap, missing = {}, {}
    local function visit(group,wreck)
        for _,entry in pairs(group.Units) do
            if entry.Units then
                visit(entry,wreck)
            else
                local id = string.lower(entry.type)
                local cfg = spec[id]
                local frame,remnant
                if wreck and not cfg then frame,remnant=salvage.Stage(id,entry,army) end
                if cfg then
                    local p, o = entry.Position, entry.Orientation
                    local height = (cfg.role=='dock' or cfg.floating) and GetSurfaceHeight or GetTerrainHeight
                    local unit = CreateUnitHPR(id,army,p[1],height(p[1],p[3]),p[3],o[1],o[2],o[3])
                    if id=='ueb1106' then Foundation(unit,cfg.pad) end
                    if cfg.pad then
                        unit.foundation={style=Random(1,1),quarterTurn=Random(1,4)}
                    end
                    if wreck then table.insert(scrap,{unit,cfg}) end
                elseif frame then
                    table.insert(scrap,{frame,remnant})
                elseif not missing[id] then
                    LOG('Unimplemented scenario unit '..id)
                    missing[id]=true
                end
            end
        end
    end
    if groups.INITIAL then visit(groups.INITIAL,false) end
    if groups.WRECKAGE then visit(groups.WRECKAGE,true) end
    -- Place the whole group before converting the abandoned sites.
    for _,pair in ipairs(scrap) do retire(pair[1],pair[2]) end
end
