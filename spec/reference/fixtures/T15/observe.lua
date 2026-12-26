local function observeTargets(unit)
    local id = unit:GetUnitId()
    local ai = unit:GetBlueprint().AI
    local targets = ai and ai.TargetBones or {}
    LOG('T15COUNT ' .. id .. ' ' .. table.getn(targets))
    for i, name in ipairs(targets) do
        local valid = unit:IsValidBone(name)
        LOG('T15SLOT ' .. id .. ' ' .. i .. ' ' .. name .. ' ' .. tostring(valid))
    end
end
