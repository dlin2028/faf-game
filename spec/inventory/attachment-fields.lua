-- Insert after the T06 prelude in a private synthetic field.
-- Only read functional fields of the mounted rules. Never enumerate a model.
local function field(path, value)
    if value == nil then return end
    local kind = type(value)
    if kind == 'number' or kind == 'string' then
        LOG('BIND|' .. path .. '|' .. kind .. '|' .. tostring(value) .. '|')
    end
end

local function selectors(path, record)
    for key, value in pairs(record or {}) do
        if type(key) == 'string' and string.find(key, 'Bone') then
            field(path .. key, value)
        end
    end
end

function OnStart(self)
    local brain = GetArmyBrain(1)
    for _, id in ipairs(RegisteredUnits) do
        local unit = brain:GetUnitBlueprint(id)
        field('unit', id)
        field('weapons', table.getn(unit.Weapon or {}))
        for i, weapon in ipairs(unit.Weapon or {}) do
            local path = 'weapon.' .. i .. '.'
            field(path .. 'Label', weapon.Label)
            selectors(path, weapon)
            field(path .. 'racks', table.getn(weapon.RackBones or {}))
            for j, rack in ipairs(weapon.RackBones or {}) do
                local prefix = path .. 'rack.' .. j .. '.'
                field(prefix .. 'RackBone', rack.RackBone)
                field(prefix .. 'muzzles', table.getn(rack.MuzzleBones or {}))
                for k, muzzle in ipairs(rack.MuzzleBones or {}) do
                    field(prefix .. 'muzzle.' .. k, muzzle)
                end
            end
        end
        for i, name in ipairs(unit.AI and unit.AI.TargetBones or {}) do
            field('target.' .. i, name)
        end
        selectors('build.', unit.General and unit.General.BuildBones)
        selectors('display.', unit.Display)
        for key, value in pairs(unit.Display or {}) do
            if type(key) == 'string' and string.find(key, '^Animation')
                and type(value) == 'string' and string.find(value, '%.sca$') then
                field('clip.' .. key, value)
            end
        end
    end
    field('complete', table.getn(RegisteredUnits))
end
